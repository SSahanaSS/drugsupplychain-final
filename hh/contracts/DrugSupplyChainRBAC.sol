// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract DrugSupplyChainRBAC {
    enum Role { None, Manufacturer, Distributor, Pharmacy, Customer }

    address public admin;

    mapping(address => Role) public roles; // account -> role

    struct Drug {
        string batchNumber;
        string drugName;
        string manufacturerName; // textual manufacturer name
        string composition;
        string productionDate;
        string expiryDate; // UNIX timestamp in string format
        uint256 price; // base price
        string qrCode;
        address currentOwner;
        bool exists;
        address[] ownershipHistory;
    }

    mapping(string => Drug) private drugs; // batchNumber -> Drug

    // Output struct to avoid stack too deep
    struct DrugView {
        string drugName;
        string manufacturer;
        string composition;
        string productionDate;
        string expiryDate;
        uint256 price;
        string qrCode;
        address currentOwner;
    }

    event RoleAssigned(address indexed account, Role role);
    event RoleRevoked(address indexed account);
    event DrugCreated(
        string batchNumber,
        string drugName,
        string manufacturer,
        string composition,
        string productionDate,
        string expiryDate,
        uint256 price,
        string qrCode,
        address currentOwner
    );
    event DrugTransferred(
        string batchNumber,
        address from,
        address to,
        string role
    );
    event CustomerPurchase(
        string batchNumber,
        address pharmacy,
        address customer,
        uint256 finalPrice
    );

    constructor() {
        admin = msg.sender;
        roles[admin] = Role.None; // admin is not automatically a business role
    }

    /* ============================
       Modifiers
    ============================ */
    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin");
        _;
    }

    modifier onlyManufacturer() {
        require(roles[msg.sender] == Role.Manufacturer, "Not a Manufacturer");
        _;
    }

    modifier onlyDistributor() {
        require(roles[msg.sender] == Role.Distributor, "Not a Distributor");
        _;
    }

    modifier onlyPharmacy() {
        require(roles[msg.sender] == Role.Pharmacy, "Not a Pharmacy");
        _;
    }

    modifier onlyCustomer() {
        require(roles[msg.sender] == Role.Customer, "Not a Customer");
        _;
    }

    /* ============================
       Role management
    ============================ */
    function registerRole(Role _role) external {

        require(_role != Role.None, "Choose a valid role");
        require(roles[msg.sender] == Role.None, "Role already assigned");
        roles[msg.sender] = _role;
        emit RoleAssigned(msg.sender, _role);
    }


    function revokeRole(address _account) external onlyAdmin {
        require(_account != address(0), "Invalid account");
        roles[_account] = Role.None;
        emit RoleRevoked(_account);
    }

    /* ============================
       Drug lifecycle (role-protected)
    ============================ */
    function addDrug(
        string memory _batchNumber,
        string memory _drugName,
        string memory _manufacturer,
        string memory _composition,
        string memory _productionDate,
        string memory _expiryDate,
        uint256 _price,
        string memory _qrCode
    ) public onlyManufacturer {
        require(!drugs[_batchNumber].exists, "Drug with this batch number already exists");

        address[] memory history;
        drugs[_batchNumber] = Drug({
            batchNumber: _batchNumber,
            drugName: _drugName,
            manufacturerName: _manufacturer,
            composition: _composition,
            productionDate: _productionDate,
            expiryDate: _expiryDate,
            price: _price,
            qrCode: _qrCode,
            currentOwner: msg.sender,
            exists: true,
            ownershipHistory: history
        });

        drugs[_batchNumber].ownershipHistory.push(msg.sender);

        emit DrugCreated(
            _batchNumber,
            _drugName,
            _manufacturer,
            _composition,
            _productionDate,
            _expiryDate,
            _price,
            _qrCode,
            msg.sender
        );
    }

    function transferToDistributor(string memory _batchNumber, address _distributor) public onlyManufacturer {
        require(roles[_distributor] == Role.Distributor, "Receiver must be Distributor");
        _transferDrug(_batchNumber, _distributor, "Distributor");
    }

    function transferToPharmacy(string memory _batchNumber, address _pharmacy) public onlyDistributor {
        require(roles[_pharmacy] == Role.Pharmacy, "Receiver must be Pharmacy");
        _transferDrug(_batchNumber, _pharmacy, "Pharmacy");
    }

    function purchaseByCustomer(string memory _batchNumber, address _customer) public onlyPharmacy {
        require(drugs[_batchNumber].exists, "Drug not found");
        require(drugs[_batchNumber].currentOwner == msg.sender, "Not the current owner");
        require(_customer != address(0), "Invalid customer address");
        require(roles[_customer] == Role.Customer, "Receiver must be Customer");

        uint256 finalPrice = getDiscountedPrice(_batchNumber);

        address previousOwner = drugs[_batchNumber].currentOwner;
        drugs[_batchNumber].currentOwner = _customer;
        drugs[_batchNumber].ownershipHistory.push(_customer);

        emit DrugTransferred(_batchNumber, previousOwner, _customer, "Customer");
        emit CustomerPurchase(_batchNumber, previousOwner, _customer, finalPrice);
    }

    function _transferDrug(string memory _batchNumber, address _to, string memory role) internal {
        require(drugs[_batchNumber].exists, "Drug not found");
        require(drugs[_batchNumber].currentOwner == msg.sender, "Not the current owner");
        require(_to != address(0), "Invalid address");

        address previousOwner = drugs[_batchNumber].currentOwner;
        drugs[_batchNumber].currentOwner = _to;
        drugs[_batchNumber].ownershipHistory.push(_to);

        emit DrugTransferred(_batchNumber, previousOwner, _to, role);
    }

    /* ============================
       Pricing / Discounts
    ============================ */
    function getDiscountedPrice(string memory _batchNumber) public view returns (uint256) {
        require(drugs[_batchNumber].exists, "Drug not found");

        Drug memory d = drugs[_batchNumber];
        uint256 basePrice = d.price;
        uint256 expiryTs = _stringToUint(d.expiryDate);

        if (expiryTs <= block.timestamp) return 0;

        uint256 daysLeft = (expiryTs - block.timestamp) / 1 days;

        if (daysLeft <= 60) return (basePrice * 90) / 100;
        if (daysLeft <= 90) return (basePrice * 95) / 100;

        return basePrice;
    }

    /* ============================
       Role-based viewing
    ============================ */
    function getDrug(string memory _batchNumber) public view returns (DrugView memory) {
        require(drugs[_batchNumber].exists, "Drug not found");
        Drug memory d = drugs[_batchNumber];
        Role r = roles[msg.sender];

        DrugView memory viewData;
        viewData.currentOwner = d.currentOwner;

        if (r == Role.Manufacturer) {
            viewData.drugName = d.drugName;
            viewData.manufacturer = d.manufacturerName;
            viewData.composition = d.composition;
            viewData.productionDate = d.productionDate;
            viewData.expiryDate = d.expiryDate;
            viewData.price = d.price;
            viewData.qrCode = d.qrCode;
        } else if (r == Role.Distributor) {
            viewData.drugName = d.drugName;
            viewData.manufacturer = d.manufacturerName;
            viewData.composition = "";
            viewData.productionDate = d.productionDate;
            viewData.expiryDate = d.expiryDate;
            viewData.price = d.price;
            viewData.qrCode = d.qrCode;
        } else if (r == Role.Pharmacy) {
            viewData.drugName = d.drugName;
            viewData.productionDate = d.productionDate;
            viewData.expiryDate = d.expiryDate;
            viewData.price = d.price;
            viewData.qrCode = d.qrCode;
        } else if (r == Role.Customer) {
            viewData.drugName = d.drugName;
            viewData.expiryDate = d.expiryDate;
            viewData.price = getDiscountedPrice(_batchNumber);
        } else {
            viewData.drugName = d.drugName;
        }

        return viewData;
    }

    /* ============================
       Ownership
    ============================ */
    function getCurrentOwner(string memory _batchNumber) public view returns (address) {
        require(drugs[_batchNumber].exists, "Drug not found");
        return drugs[_batchNumber].currentOwner;
    }

    function getOwnershipHistory(string memory _batchNumber) public view returns (address[] memory) {
        require(drugs[_batchNumber].exists, "Drug not found");
        return drugs[_batchNumber].ownershipHistory;
    }

    /* ============================
       Utilities
    ============================ */
    function _stringToUint(string memory s) internal pure returns (uint256) {
        bytes memory b = bytes(s);
        uint256 result = 0;
        for (uint256 i = 0; i < b.length; i++) {
            require(uint8(b[i]) >= 48 && uint8(b[i]) <= 57, "Invalid expiry timestamp string");
            result = result * 10 + (uint8(b[i]) - 48);
        }
        return result;
    }
}

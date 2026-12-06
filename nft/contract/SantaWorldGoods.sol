// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";
import {Base64} from "@openzeppelin/contracts/utils/Base64.sol";

/// @title 산타월드 굿즈·작품 NFT
/// @notice 맵 안에서 굿즈, 드로잉 작품, 또는 누구나 올린 사진을 고르면
///         가상화폐로 결제하고 그 자리에서 NFT 한 개를 새로 발행해 산 사람 지갑으로 보냅니다.
///         돈은 계약에 쌓이지 않고 바로 판매자에게 갑니다.
///
///  - 공식 상품(굿즈 0~999, 드로잉 전시장 1000~999999): 관리자가 가격을 정하고, 대금은 payee 지갑으로.
///  - 모두의 사진(1000000번부터): 누구나 사진을 올려 가격을 정해 팔 수 있고,
///    대금은 사진 올린 사람에게, 수수료(feeBps)만 payee 지갑으로. 사진은 블록체인 안에 직접 저장(서버 필요 없음).
contract SantaWorldGoods is ERC721 {
    using Strings for uint256;
    using Strings for address;

    uint256 public constant COMMUNITY_BASE = 1_000_000;
    uint256 public constant MAX_IMAGE = 24_000; // 사진 데이터 최대 바이트
    uint256 public constant MAX_NAME = 80;

    struct Item {
        address creator;  // 대금 받는 사람 (공식 상품은 0 = payee)
        uint128 price;    // wei. 0이면 판매 안 함
        uint64 left;      // 남은 수량. type(uint64).max = 무제한
        uint32 sold;
        bool hidden;      // 신고 등으로 숨김
    }

    address public owner;
    address payable public payee;
    uint16 public feeBps = 1000; // 모두의 사진 수수료 10%
    string private _base;        // 공식 상품 정보 파일 주소 앞부분

    uint256 public totalMinted;
    uint256 public communityCount;
    mapping(uint256 => Item) public items;
    mapping(uint256 => uint256) public itemOf; // NFT 번호 => 상품 번호
    mapping(address => mapping(uint256 => uint256)) public ownedCount;
    mapping(uint256 => string) public nameOf;  // 모두의 사진 제목
    mapping(uint256 => address) private _img;  // 모두의 사진 데이터 (SSTORE2)
    uint256 private _lock = 1;

    event Bought(address indexed buyer, uint256 indexed itemId, uint256 indexed tokenId, uint256 price);
    event PriceSet(uint256 indexed itemId, uint256 price, uint256 supply);
    event Listed(address indexed creator, uint256 indexed itemId, uint256 price, uint256 supply);
    event Hidden(uint256 indexed itemId, bool hidden);

    error NotOwner();
    error NotForSale(uint256 itemId);
    error WrongPayment(uint256 sent, uint256 price);
    error SoldOut(uint256 itemId);
    error PayFailed();
    error BadInput();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    modifier nonReentrant() {
        require(_lock == 1, "reentrant");
        _lock = 2;
        _;
        _lock = 1;
    }

    constructor(address payable payee_, string memory baseURI_) ERC721("Santa World Goods", "SANTA") {
        owner = msg.sender;
        payee = payee_ == address(0) ? payable(msg.sender) : payee_;
        _base = baseURI_;
    }

    // ---------- 사기 ----------
    /// @notice 상품을 사고 NFT를 바로 발행합니다. 정확히 가격만큼 보내야 해요.
    function buy(uint256 itemId) external payable nonReentrant returns (uint256 tokenId) {
        Item storage it = items[itemId];
        uint256 price = it.price;
        if (price == 0 || it.hidden) revert NotForSale(itemId);
        if (msg.value != price) revert WrongPayment(msg.value, price);
        if (it.left == 0) revert SoldOut(itemId);
        if (it.left != type(uint64).max) it.left -= 1;
        it.sold += 1;

        tokenId = ++totalMinted;
        itemOf[tokenId] = itemId;
        _safeMint(msg.sender, tokenId);
        emit Bought(msg.sender, itemId, tokenId, price);

        if (it.creator == address(0)) {
            _pay(payee, price);
        } else {
            uint256 fee = (price * feeBps) / 10_000;
            if (fee > 0) _pay(payee, fee);
            _pay(it.creator, price - fee);
        }
    }

    function ownsItem(address who, uint256 itemId) external view returns (bool) {
        return ownedCount[who][itemId] > 0;
    }

    // ---------- 모두의 사진: 누구나 올려서 팔기 ----------
    /// @param name 제목 (따옴표·역슬래시·줄바꿈 없이, 80바이트까지)
    /// @param image "data:image/jpeg;base64,..." 같은 사진 데이터, 또는 https:// / ipfs:// 주소
    /// @param supply 몇 개 팔지. 0이면 무제한
    function list(string calldata name, string calldata image, uint256 price, uint256 supply) external returns (uint256 itemId) {
        bytes calldata n = bytes(name);
        bytes calldata im = bytes(image);
        if (n.length == 0 || n.length > MAX_NAME || im.length == 0 || im.length > MAX_IMAGE) revert BadInput();
        if (price == 0 || price > type(uint128).max || supply > type(uint64).max) revert BadInput();
        for (uint256 i; i < n.length; ++i) {
            bytes1 c = n[i];
            if (c == '"' || c == "\\" || uint8(c) < 0x20) revert BadInput();
        }
        for (uint256 i; i < im.length; ++i) {
            bytes1 c = im[i];
            if (c == '"' || c == "\\" || uint8(c) < 0x20) revert BadInput();
        }
        itemId = COMMUNITY_BASE + communityCount++;
        items[itemId] = Item(msg.sender, uint128(price), supply == 0 ? type(uint64).max : uint64(supply), 0, false);
        nameOf[itemId] = name;
        _img[itemId] = _write(im);
        emit Listed(msg.sender, itemId, price, supply);
    }

    /// @notice 올린 사람이 가격 바꾸기 / 판매 멈추기(가격 0)
    function setListingPrice(uint256 itemId, uint256 price) external {
        Item storage it = items[itemId];
        if (itemId < COMMUNITY_BASE || it.creator != msg.sender || price > type(uint128).max) revert NotOwner();
        it.price = uint128(price);
        emit PriceSet(itemId, price, it.left);
    }

    function imageOf(uint256 itemId) public view returns (string memory) {
        address p = _img[itemId];
        if (p == address(0)) return "";
        uint256 size = p.code.length - 1;
        bytes memory out = new bytes(size);
        assembly { extcodecopy(p, add(out, 32), 1, size) }
        return string(out);
    }

    /// @notice 모두의 사진 목록을 한 번에 읽기 (사진 데이터 빼고)
    function communityPage(uint256 from, uint256 count)
        external view
        returns (uint256[] memory ids, address[] memory creators, uint256[] memory prices, uint256[] memory lefts, uint256[] memory solds, bool[] memory hiddens, string[] memory names)
    {
        uint256 end = from + count > communityCount ? communityCount : from + count;
        uint256 len = end > from ? end - from : 0;
        ids = new uint256[](len); creators = new address[](len); prices = new uint256[](len);
        lefts = new uint256[](len); solds = new uint256[](len); hiddens = new bool[](len); names = new string[](len);
        for (uint256 k; k < len; ++k) {
            uint256 id = COMMUNITY_BASE + from + k;
            Item storage it = items[id];
            ids[k] = id; creators[k] = it.creator; prices[k] = it.price; lefts[k] = it.left;
            solds[k] = it.sold; hiddens[k] = it.hidden; names[k] = nameOf[id];
        }
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        uint256 itemId = itemOf[tokenId];
        if (itemId < COMMUNITY_BASE) return string.concat(_base, itemId.toString(), ".json");
        string memory json = string.concat(
            '{"name":"', nameOf[itemId], " #", tokenId.toString(),
            '","description":"Santa World community photo. Creator ', items[itemId].creator.toHexString(),
            '","image":"', imageOf(itemId),
            '","attributes":[{"trait_type":"kind","value":"photo"},{"trait_type":"item","value":"', itemId.toString(), '"}]}'
        );
        return string.concat("data:application/json;base64,", Base64.encode(bytes(json)));
    }

    // ---------- 관리자 ----------
    /// @notice 공식 상품(굿즈·드로잉) 가격·수량 정하기. supply 0 = 무제한, price 0 = 판매 중지
    function setItems(uint256[] calldata ids, uint256[] calldata prices, uint256[] calldata supply) external onlyOwner {
        if (ids.length != prices.length || ids.length != supply.length) revert BadInput();
        for (uint256 i; i < ids.length; ++i) {
            if (ids[i] >= COMMUNITY_BASE || prices[i] > type(uint128).max || supply[i] > type(uint64).max) revert BadInput();
            Item storage it = items[ids[i]];
            it.price = uint128(prices[i]);
            it.left = supply[i] == 0 ? type(uint64).max : uint64(supply[i]);
            emit PriceSet(ids[i], prices[i], supply[i]);
        }
    }

    /// @notice 신고된 사진·작품 숨기기 (판매 중지)
    function setHidden(uint256 itemId, bool h) external onlyOwner {
        items[itemId].hidden = h;
        emit Hidden(itemId, h);
    }

    function setFeeBps(uint16 f) external onlyOwner {
        if (f > 3000) revert BadInput();
        feeBps = f;
    }

    function setPayee(address payable p) external onlyOwner { payee = p; }
    function setBaseURI(string calldata b) external onlyOwner { _base = b; }
    function transferOwnership(address o) external onlyOwner { owner = o; }

    // ---------- 내부 ----------
    function _pay(address to, uint256 amt) private {
        (bool ok, ) = payable(to).call{value: amt}("");
        if (!ok) revert PayFailed();
    }

    /// @dev 데이터를 작은 계약의 코드로 저장 (SSTORE2 방식, 저장비가 훨씬 싸요)
    function _write(bytes calldata data) private returns (address p) {
        bytes memory runtime = abi.encodePacked(hex"00", data);
        bytes memory creation = abi.encodePacked(hex"63", uint32(runtime.length), hex"80600E6000396000F3", runtime);
        assembly { p := create(0, add(creation, 32), mload(creation)) }
        if (p == address(0)) revert BadInput();
    }

    function _update(address to, uint256 tokenId, address auth) internal override returns (address from) {
        from = super._update(to, tokenId, auth);
        uint256 item = itemOf[tokenId];
        if (from != address(0)) ownedCount[from][item] -= 1;
        if (to != address(0)) ownedCount[to][item] += 1;
    }
}

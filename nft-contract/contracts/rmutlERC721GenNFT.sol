// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Burnable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/interfaces/IERC2981.sol";
import "@openzeppelin/contracts/interfaces/IERC165.sol";

contract GenerativeNFT is ERC721URIStorage, ERC721Burnable, Ownable, IERC2981 {
    uint256 private _nextTokenId;
    uint256 public maxSupply;
    uint256 public royaltyPercentage;
    address public royaltyReceiver;
    address public paymentReceiver;

    event MaxSupplyUpdated(uint256 newMaxSupply);
    event RoyaltyUpdated(uint256 newPercentage, address newReceiver);
    event PaymentReceiverUpdated(address newReceiver);

    constructor(
        address initialOwner,
        string memory name_,
        string memory symbol_,
        uint256 _maxSupply,
        uint256 _royaltyPercentage,
        address _royaltyReceiver,
        address _paymentReceiver
    ) ERC721(name_, symbol_) Ownable(initialOwner) {
        maxSupply = _maxSupply;
        royaltyPercentage = _royaltyPercentage;
        royaltyReceiver = _royaltyReceiver != address(0) ? _royaltyReceiver : initialOwner;
        paymentReceiver = _paymentReceiver != address(0) ? _paymentReceiver : initialOwner;
        emit PaymentReceiverUpdated(paymentReceiver);
    }

    function mintNFT(address to, string memory _tokenURI) public payable returns (uint256) {
        require(totalSupply() < maxSupply, "Max supply reached");
        uint256 tokenId = _nextTokenId;
        _nextTokenId++;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, _tokenURI);
        if (msg.value > 0) {
            (bool success, ) = payable(paymentReceiver).call{value: msg.value}("");
            require(success, "Payment failed");
        }
        return tokenId;
    }

    function totalSupply() public view returns (uint256) {
        return _nextTokenId;
    }

    function setMaxSupply(uint256 _maxSupply) public onlyOwner {
        require(_maxSupply >= totalSupply(), "Max supply must be >= current supply");
        maxSupply = _maxSupply;
        emit MaxSupplyUpdated(_maxSupply);
    }

    function setRoyaltyInfo(uint256 _royaltyPercentage, address _royaltyReceiver) public onlyOwner {
        require(_royaltyPercentage <= 10000, "Royalty too high");
        require(_royaltyReceiver != address(0), "Invalid receiver");
        royaltyPercentage = _royaltyPercentage;
        royaltyReceiver = _royaltyReceiver;
        emit RoyaltyUpdated(_royaltyPercentage, _royaltyReceiver);
    }

    function royaltyInfo(uint256 tokenId, uint256 salePrice) external view override returns (address receiver, uint256 royaltyAmount) {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        uint256 amount = (salePrice * royaltyPercentage) / 10000;
        return (royaltyReceiver, amount);
    }

    function tokenURI(uint256 tokenId) public view override(ERC721URIStorage, ERC721) returns (string memory) {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(bytes4 interfaceId) public view override(ERC721URIStorage, ERC721, IERC165) returns (bool) {
        return interfaceId == type(IERC2981).interfaceId || super.supportsInterface(interfaceId);
    }
}

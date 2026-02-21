// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/token/ERC1155/extensions/ERC1155Burnable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/interfaces/IERC2981.sol";
import "@openzeppelin/contracts/interfaces/IERC165.sol";

/**
 * @title CollectionNFT
 * @dev ERC1155 token with supply tracking, burn, and royalty support
 */
contract CollectionNFT is ERC1155, ERC1155Burnable, Ownable, IERC2981 {
    mapping(uint256 => uint256) public tokenMaxSupply;
    mapping(uint256 => uint256) public tokenTotalMinted;
    mapping(uint256 => string) private _tokenURIs;

    uint256 public royaltyPercentage; // in basis points
    address public royaltyReceiver;
    address public paymentReceiver;

    event TokenMaxSupplySet(uint256 indexed tokenId, uint256 maxSupply);
    event RoyaltyUpdated(uint256 newPercentage, address newReceiver);
    event PaymentReceiverUpdated(address newReceiver);

    constructor(
        address initialOwner,
        string memory baseUri,
        uint256 _royaltyPercentage,
        address _royaltyReceiver,
        address _paymentReceiver
    ) ERC1155(baseUri) Ownable(initialOwner) {
        royaltyPercentage = _royaltyPercentage;
        royaltyReceiver = _royaltyReceiver != address(0)
            ? _royaltyReceiver
            : initialOwner;
        paymentReceiver = _paymentReceiver != address(0) ? _paymentReceiver : initialOwner;
        emit PaymentReceiverUpdated(paymentReceiver);
    }

    /**
     * @dev Mint tokens with supply control - anyone can mint if supply allows
     */
    function mint(
        address account,
        uint256 id,
        uint256 amount,
        bytes memory data
    ) public payable {
        require(
            tokenTotalMinted[id] + amount <= tokenMaxSupply[id],
            "Exceeds max supply"
        );
        tokenTotalMinted[id] += amount;
        _mint(account, id, amount, data);
        if (msg.value > 0) {
            (bool success, ) = payable(paymentReceiver).call{value: msg.value}("");
            require(success, "Payment failed");
        }
    }

    /**
     * @dev Set max supply for a token ID
     */
    function setTokenMaxSupply(uint256 tokenId, uint256 maxSupply)
        public
        onlyOwner
    {
        require(
            maxSupply >= tokenTotalMinted[tokenId],
            "Max supply must be >= minted"
        );
        tokenMaxSupply[tokenId] = maxSupply;
        emit TokenMaxSupplySet(tokenId, maxSupply);
    }

    /**
     * @dev Set max supply for multiple token IDs in one transaction
     */
    function setBatchTokenMaxSupply(uint256[] calldata maxSupplies) public onlyOwner {
        for (uint256 i = 0; i < maxSupplies.length; i++) {
            require(
                maxSupplies[i] >= tokenTotalMinted[i],
                "Max supply must be >= minted"
            );
            tokenMaxSupply[i] = maxSupplies[i];
            emit TokenMaxSupplySet(i, maxSupplies[i]);
        }
    }

    /**
     * @dev Set custom URI for specific token - allow minter to set URI
     */
    function setTokenURI(uint256 tokenId, string memory tokenUri)
        public
    {
        // Allow token holder or owner to set URI
        require(
            balanceOf(msg.sender, tokenId) > 0 || msg.sender == owner(),
            "Not token holder or owner"
        );
        _tokenURIs[tokenId] = tokenUri;
    }

    /**
     * @dev Get custom URI if set, otherwise use base URI
     */
    function uri(uint256 tokenId)
        public
        view
        override(ERC1155)
        returns (string memory)
    {
        if (bytes(_tokenURIs[tokenId]).length > 0) {
            return _tokenURIs[tokenId];
        }
        return super.uri(tokenId);
    }

    /**
     * @dev Set royalty info for EIP-2981
     */
    function setRoyaltyInfo(uint256 _royaltyPercentage, address _royaltyReceiver)
        public
        onlyOwner
    {
        require(_royaltyPercentage <= 10000, "Royalty too high");
        require(_royaltyReceiver != address(0), "Invalid receiver");
        royaltyPercentage = _royaltyPercentage;
        royaltyReceiver = _royaltyReceiver;
        emit RoyaltyUpdated(_royaltyPercentage, _royaltyReceiver);
    }

    /**
     * @dev EIP-2981 royalty info
     */
    function royaltyInfo(uint256 tokenId, uint256 salePrice)
        external
        view
        override
        returns (address receiver, uint256 royaltyAmount)
    {
        require(tokenMaxSupply[tokenId] > 0, "Token does not exist");
        uint256 amount = (salePrice * royaltyPercentage) / 10000;
        return (royaltyReceiver, amount);
    }

    /**
     * @dev Override supportsInterface
     */
    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC1155, IERC165)
        returns (bool)
    {
        return
            interfaceId == type(IERC2981).interfaceId ||
            super.supportsInterface(interfaceId);
    }
}

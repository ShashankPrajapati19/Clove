// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract IdentityRegistry {
    struct Identity {
        string ipfsHash;
        uint256 timestamp;
    }

    struct Document {
        string hash;
        string docType;
        uint256 timestamp;
    }

    mapping(address => Identity) public identities;
    mapping(address => Document[]) private documents;

    function registerIdentity(string memory _ipfsHash) public {
        identities[msg.sender] = Identity(_ipfsHash, block.timestamp);
    }

    function getIdentity(address user) public view returns (string memory, uint256) {
        Identity memory id = identities[user];
        return (id.ipfsHash, id.timestamp);
    }

    function uploadDocument(string memory hash, string memory docType) public {
        documents[msg.sender].push(Document(hash, docType, block.timestamp));
    }

    function getDocuments(address user) public view returns (Document[] memory) {
        return documents[user];
    }
}
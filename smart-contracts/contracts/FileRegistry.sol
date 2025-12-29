// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title FileRegistry - Stores IPFS CIDs and access control for a decentralized file vault.
contract FileRegistry {
    struct FileRecord {
        string cid;
        string name;
        address owner;
        bool isPublic;
        uint256 uploadedAt;
        address[] sharedWith;
        mapping(address => bool) sharedMap;
    }

    uint256 private _fileIds;
    mapping(uint256 => FileRecord) private _files;
    mapping(address => uint256[]) private _ownerFiles;
    mapping(address => uint256[]) private _sharedFiles;

    event FileUploaded(
        uint256 indexed fileId,
        address indexed owner,
        string cid,
        string name,
        bool isPublic
    );
    event AccessGranted(uint256 indexed fileId, address indexed grantee);
    event AccessRevoked(uint256 indexed fileId, address indexed grantee);
    event PublicAccessUpdated(uint256 indexed fileId, bool isPublic);

    /// Upload a new file reference (CID + metadata).
    function uploadFile(
        string calldata cid,
        string calldata name,
        bool isPublic
    ) external returns (uint256) {
        require(bytes(cid).length > 0, "CID required");
        require(bytes(name).length > 0, "Name required");

        _fileIds += 1;
        uint256 newId = _fileIds;

        FileRecord storage record = _files[newId];
        record.cid = cid;
        record.name = name;
        record.owner = msg.sender;
        record.isPublic = isPublic;
        record.uploadedAt = block.timestamp;

        _ownerFiles[msg.sender].push(newId);

        emit FileUploaded(newId, msg.sender, cid, name, isPublic);
        return newId;
    }

    /// Grant read access to another address.
    function grantAccess(uint256 fileId, address grantee) external {
        FileRecord storage record = _requireOwned(fileId);
        require(grantee != address(0), "Invalid grantee");
        require(grantee != record.owner, "Owner already has access");

        if (!record.sharedMap[grantee]) {
            record.sharedMap[grantee] = true;
            record.sharedWith.push(grantee);
            _sharedFiles[grantee].push(fileId);
            emit AccessGranted(fileId, grantee);
        }
    }

    /// Revoke a previously granted access.
    function revokeAccess(uint256 fileId, address grantee) external {
        FileRecord storage record = _requireOwned(fileId);
        if (record.sharedMap[grantee]) {
            record.sharedMap[grantee] = false;
            _removeShared(record, grantee);
            _removeFromSharedFiles(grantee, fileId);
            emit AccessRevoked(fileId, grantee);
        }
    }

    /// Toggle public visibility for a file.
    function setPublic(uint256 fileId, bool isPublic) external {
        FileRecord storage record = _requireOwned(fileId);
        record.isPublic = isPublic;
        emit PublicAccessUpdated(fileId, isPublic);
    }

    /// Returns file metadata and shared list if caller has access.
    function getFile(
        uint256 fileId
    )
        external
        view
        returns (
            string memory cid,
            string memory name,
            address owner,
            bool isPublic,
            uint256 uploadedAt,
            address[] memory sharedWith
        )
    {
        FileRecord storage record = _requireExists(fileId);
        require(
            _canRead(record, msg.sender),
            "Caller is not authorized to read"
        );

        return (
            record.cid,
            record.name,
            record.owner,
            record.isPublic,
            record.uploadedAt,
            record.sharedWith
        );
    }

    /// Check whether a user can read a file.
    function hasAccess(
        uint256 fileId,
        address user
    ) public view returns (bool) {
        FileRecord storage record = _requireExists(fileId);
        return _canRead(record, user);
    }

    /// List file IDs owned by a wallet.
    function getFilesByOwner(
        address owner
    ) external view returns (uint256[] memory) {
        return _ownerFiles[owner];
    }

    /// Convenience helper for the caller's own files.
    function getMyFiles() external view returns (uint256[] memory) {
        return _ownerFiles[msg.sender];
    }

    /// Get files shared with the caller.
    function getSharedWithMe() external view returns (uint256[] memory) {
        return _sharedFiles[msg.sender];
    }

    function _requireExists(
        uint256 fileId
    ) internal view returns (FileRecord storage record) {
        record = _files[fileId];
        require(record.owner != address(0), "File not found");
    }

    function _requireOwned(
        uint256 fileId
    ) internal view returns (FileRecord storage record) {
        record = _requireExists(fileId);
        require(record.owner == msg.sender, "Caller is not owner");
    }

    function _canRead(
        FileRecord storage record,
        address user
    ) internal view returns (bool) {
        if (record.owner == user) return true;
        if (record.isPublic) return true;
        return record.sharedMap[user];
    }

    function _removeShared(
        FileRecord storage record,
        address grantee
    ) internal {
        uint256 length = record.sharedWith.length;
        for (uint256 i = 0; i < length; i++) {
            if (record.sharedWith[i] == grantee) {
                record.sharedWith[i] = record.sharedWith[length - 1];
                record.sharedWith.pop();
                break;
            }
        }
    }

    function _removeFromSharedFiles(
        address grantee,
        uint256 fileId
    ) internal {
        uint256[] storage shared = _sharedFiles[grantee];
        uint256 length = shared.length;
        for (uint256 i = 0; i < length; i++) {
            if (shared[i] == fileId) {
                shared[i] = shared[length - 1];
                shared.pop();
                break;
            }
        }
    }
}



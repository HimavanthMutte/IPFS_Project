# How the Application Works

## Overview
This is a **Decentralized File Storage DApp** that allows users to upload files to IPFS, store metadata on a blockchain, and manage access control. It combines Web3.Storage for file hosting, Ethereum smart contracts for access management, and a Next.js frontend for user interaction.

## Architecture

### 1. **Frontend (Next.js)**
Located in `frontend/` folder, built with:
- **Framework**: Next.js 16 with App Router
- **UI Library**: React 19
- **Styling**: Tailwind CSS v4
- **Animations**: Framer Motion
- **Web3 Integration**: ethers.js v6
- **Storage Client**: Web3.Storage

**Key Features:**
- Wallet connection (MetaMask compatible)
- File upload interface
- File management dashboard
- Access control UI (grant/revoke permissions)
- Public/private file toggle
- Download via IPFS gateway
- Dark mode with glass morphism design
- Real-time UI animations

### 2. **Smart Contract (Solidity)**
Located in `smart-contracts/contracts/FileRegistry.sol`

**Purpose**: Manages file metadata and access control on the blockchain.

**Key Data Structures:**
- `FileRecord`: Stores file metadata including:
  - `cid`: IPFS Content Identifier
  - `name`: File name
  - `owner`: Wallet address of file owner
  - `isPublic`: Public/private flag
  - `uploadedAt`: Timestamp
  - `sharedWith`: Array of wallet addresses with access
  - `sharedMap`: Mapping for efficient access checks

**Core Functions:**
- `uploadFile()`: Creates a new file record on-chain with IPFS CID
- `grantAccess()`: Shares file with another wallet address
- `revokeAccess()`: Removes access from a wallet
- `setPublic()`: Toggles between public and private
- `getFile()`: Retrieves file metadata
- `getMyFiles()`: Returns all files owned by caller
- `getSharedWithMe()`: Returns files shared with caller
- `hasAccess()`: Checks if address has access to file

**Events:**
- `FileUploaded`: Emitted when file is uploaded
- `AccessGranted`: Emitted when access is granted
- `AccessRevoked`: Emitted when access is revoked
- `PublicAccessUpdated`: Emitted when public status changes

### 3. **Storage Layer (IPFS via Web3.Storage)**
- Files are uploaded to IPFS (distributed file system)
- Web3.Storage API handles IPFS pinning (ensures file persistence)
- Files are accessed via IPFS gateway (e.g., `https://dweb.link/ipfs/<CID>`)
- Only the content hash (CID) is stored on-chain, not the file itself

## User Workflow

### 1. **Connect Wallet**
User clicks "Connect Wallet" → MetaMask popup → User approves connection → Wallet address is stored in app state

### 2. **Upload File**
1. User selects file from computer
2. File is sent to Web3.Storage
3. Web3.Storage returns IPFS CID (content hash)
4. User sets file name and chooses public/private
5. Frontend calls `uploadFile()` smart contract function
6. Transaction is signed and sent to blockchain
7. Smart contract creates `FileRecord` with CID and metadata
8. Event is emitted and file appears in user's dashboard

### 3. **View Files**
- **My Files**: Displays files owned by current user (from `getMyFiles()`)
- **Shared With Me**: Displays files other users shared (from `getSharedWithMe()`)
- **Public Files**: Accessible to anyone with the link

### 4. **Share File**
1. File owner enters recipient's wallet address
2. Frontend calls `grantAccess(fileId, recipientAddress)`
3. Smart contract adds recipient to `sharedWith` array
4. Recipient can now see file in "Shared With Me" section
5. Recipient gets direct link to download via IPFS gateway

### 5. **Download File**
- Click download button → IPFS gateway URL opens
- Browser fetches file from IPFS network using CID
- File is downloaded locally

### 6. **Revoke Access**
- File owner clicks revoke on a shared user
- Frontend calls `revokeAccess(fileId, address)`
- Smart contract removes user from `sharedWith` array
- User no longer sees file in dashboard

### 7. **Toggle Public/Private**
- Owner clicks lock/unlock icon
- Frontend calls `setPublic(fileId, bool)`
- Changes whether file is accessible to everyone or only shared users

## Key Technical Concepts

### Smart Contract Deployment
- Contracts are compiled with Hardhat (TypeScript framework)
- Deployed to Ethereum testnet (Sepolia) or local Hardhat node
- Each deployment updates `NEXT_PUBLIC_CONTRACT_ADDRESS` in frontend `.env`

### Transaction Flow
1. User action on frontend triggers contract function
2. ethers.js creates transaction
3. MetaMask intercepts and displays transaction details
4. User approves signature
5. Transaction sent to blockchain network
6. Smart contract executes function
7. State changes are recorded on-chain permanently

### Access Control
- Only file owner can grant/revoke access or change public status
- Access checks use efficient mapping (`sharedMap`) to prevent duplicate shares
- Public files bypass access control (anyone can see metadata)

### IPFS Gateway
- Frontend uses `https://dweb.link/ipfs/` as default gateway
- CID is appended to create download link: `gateway + CID`
- Multiple gateways available (Cloudflare, Protocol Labs, etc.)

## Security Considerations
- **Private Keys**: Never stored in frontend; MetaMask holds user keys
- **File Encryption**: Not currently implemented; files are public on IPFS once uploaded
- **On-Chain Access Control**: Metadata access is enforced at smart contract level
- **Client-Side Only**: All encryption should happen before upload to IPFS for true privacy

## Environment Setup
- **Frontend `.env`**: Contains Web3.Storage token, contract address, network name
- **Smart Contracts `.env`**: Contains RPC URLs, private key for deployment, Etherscan API key
- All sensitive data is externalized and never committed to git

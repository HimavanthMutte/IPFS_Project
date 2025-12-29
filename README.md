# Decentralized File Storage DApp

IPFS-backed file uploads with on-chain metadata and wallet-based access control.

## Stack
- Frontend: Next.js (App Router), Tailwind v4, Framer Motion, ethers v6.
- Storage: IPFS via Web3.Storage client.
- Smart contracts: Hardhat (TypeScript) + Solidity `FileRegistry`.

## Setup
1) Install deps  
```bash
cd frontend && npm install
cd ../smart-contracts && npm install
```

2) Environment
- `frontend/.env` (use `env.example`):  
  - `NEXT_PUBLIC_WEB3_STORAGE_TOKEN` – API token for Web3.Storage  
  - `NEXT_PUBLIC_CONTRACT_ADDRESS` – deployed FileRegistry address  
  - `NEXT_PUBLIC_NETWORK_NAME` – e.g. `sepolia`
- `smart-contracts/.env` (copy from `env.example`):  
  - `SEPOLIA_RPC_URL`, `PRIVATE_KEY`, `ETHERSCAN_API_KEY` (optional)

## Smart contracts
```bash
cd smart-contracts
npx hardhat test          # run unit tests
npx hardhat compile       # build
npx hardhat node          # local chain
npx hardhat run scripts/deploy.ts --network sepolia   # deploy (env vars needed)
```

## Frontend
```bash
cd frontend
npm run dev
# open http://localhost:3000
```
Features:
- Connect wallet (MetaMask).
- Upload file -> IPFS (Web3.Storage) -> save CID on-chain.
- Toggle public/private, share by wallet, download via gateway link.
- Animated dark/glass UI with responsive grid.

## Notes
- Use a public IPFS gateway like `https://dweb.link/ipfs/<CID>` (default in UI).
- Client-side encryption can be added before uploading for extra privacy.






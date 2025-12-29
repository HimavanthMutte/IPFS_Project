# Getting Started - How to Start the Application

## Prerequisites
- **Node.js**: Version 18+ (with npm)
- **Git**: For cloning and version control
- **MetaMask**: Browser extension for wallet connection
- **Ethereum Testnet**: Sepolia testnet account with test ETH (or local Hardhat node)

## Directory Structure
```
Block Chain Project/
├── frontend/              # Next.js application
├── smart-contracts/       # Hardhat Solidity contracts
├── README.md             # Project overview
├── HOW_IT_WORKS.md       # Architecture & workflow
└── GETTING_STARTED.md    # This file
```

---

## Step 1: Clone & Install Dependencies

### Clone the Repository
```bash
cd "Block Chain Project"
```

### Install Frontend Dependencies
```bash
cd frontend
npm install
```

### Install Smart Contract Dependencies
```bash
cd ../smart-contracts
npm install
```

---

## Step 2: Configure Environment Variables

### Frontend Configuration
1. Navigate to `frontend/` folder
2. Create `.env.local` file (copy from `env.example` if available)
3. Add the following variables:

```env
NEXT_PUBLIC_WEB3_STORAGE_TOKEN=your_web3_storage_token_here
NEXT_PUBLIC_CONTRACT_ADDRESS=0x...deployed_contract_address
NEXT_PUBLIC_NETWORK_NAME=sepolia
```

**Where to get these:**
- **WEB3_STORAGE_TOKEN**: 
  - Go to https://web3.storage
  - Create free account
  - Generate API token in dashboard
- **CONTRACT_ADDRESS**: 
  - Deploy smart contract first (see Step 3)
  - Copy deployed contract address
- **NETWORK_NAME**: 
  - Use `sepolia` for Ethereum testnet
  - Or `localhost` if running local Hardhat node

### Smart Contracts Configuration
1. Navigate to `smart-contracts/` folder
2. Create `.env` file (copy from `env.example`)
3. Add the following variables:

```env
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/your_key_here
PRIVATE_KEY=your_private_key_here
ETHERSCAN_API_KEY=optional_for_verification
```

**Where to get these:**
- **SEPOLIA_RPC_URL**:
  - Go to https://www.alchemy.com (free tier available)
  - Create account
  - Create Sepolia app
  - Copy API URL
- **PRIVATE_KEY**:
  - From MetaMask: Settings → Account Details → Export Private Key
  - ⚠️ **NEVER commit this to git!** Keep it secret!
- **ETHERSCAN_API_KEY** (optional):
  - Go to https://etherscan.io/apis
  - Create account
  - Generate API key

---

## Step 3: Deploy Smart Contract

### Option A: Deploy to Sepolia Testnet

1. **Compile the contract:**
   ```bash
   cd smart-contracts
   npx hardhat compile
   ```

2. **Fund your wallet with test ETH:**
   - Go to https://sepoliafaucet.com
   - Enter your MetaMask address
   - Request test ETH (may take a few minutes)

3. **Deploy to Sepolia:**
   ```bash
   npx hardhat run scripts/deploy.ts --network sepolia
   ```

4. **Save the output contract address:**
   - Output will show: `FileRegistry deployed to: 0x...`
   - Copy this address to `NEXT_PUBLIC_CONTRACT_ADDRESS` in frontend `.env.local`

### Option B: Deploy to Local Hardhat Node

1. **Start local blockchain in one terminal:**
   ```bash
   cd smart-contracts
   npx hardhat node
   ```
   Output will show accounts with test ETH

2. **In another terminal, deploy to localhost:**
   ```bash
   cd smart-contracts
   npx hardhat run scripts/deploy.ts --network localhost
   ```

3. **Add localhost network to MetaMask:**
   - Network Name: `Hardhat Local`
   - RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `31337`
   - Currency Symbol: `ETH`

4. **Import test account into MetaMask:**
   - Copy private key from Hardhat node output
   - In MetaMask: Settings → Add Account → Private Key
   - Paste key

5. **Save the deployed contract address:**
   - Copy to `NEXT_PUBLIC_CONTRACT_ADDRESS` in frontend `.env.local`
   - Set `NEXT_PUBLIC_NETWORK_NAME=localhost`

---

## Step 4: Start the Frontend

1. **Navigate to frontend folder:**
   ```bash
   cd frontend
   ```

2. **Build the application (optional, for production):**
   ```bash
   npm run build
   ```

3. **Start development server:**
   ```bash
   npm run dev
   ```

4. **Open in browser:**
   - Navigate to `http://localhost:3000`
   - Allow MetaMask to connect
   - You should see the decentralized file storage UI

---

## Step 5: Use the Application

### Connect Your Wallet
1. Click "Connect Wallet" button
2. MetaMask popup appears
3. Select account and click "Connect"
4. Your wallet address appears in top-right corner

### Upload a File
1. Click "Upload File" button
2. Select file from your computer
3. Enter file name
4. Choose "Public" or "Private"
5. Click "Upload"
6. Approve transaction in MetaMask
7. Wait for transaction confirmation
8. File appears in "My Files" section

### Share a File
1. In "My Files", find the file you want to share
2. Click "Share" icon
3. Enter recipient's wallet address
4. Click "Grant Access"
5. Approve transaction in MetaMask
6. Recipient can now see file in "Shared With Me"

### Download a File
1. Click file in dashboard
2. Click "Download" button
3. Browser opens IPFS gateway link
4. File downloads to your computer

### Revoke Access
1. On a file you shared, click "Users" icon
2. Find the person to revoke access
3. Click "Revoke"
4. Approve transaction in MetaMask
5. User can no longer see the file

### Toggle Public/Private
1. On a file you own, click lock/unlock icon
2. Confirm change
3. Approve transaction in MetaMask

---

## Useful Commands

### Frontend
```bash
cd frontend

npm run dev          # Start development server (http://localhost:3000)
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint code validation
```

### Smart Contracts
```bash
cd smart-contracts

npx hardhat compile          # Compile Solidity contracts
npx hardhat test             # Run unit tests
npx hardhat clean            # Clean build artifacts
npx hardhat node             # Start local test network
npx hardhat run scripts/deploy.ts --network sepolia     # Deploy to Sepolia
npx hardhat run scripts/deploy.ts --network localhost   # Deploy locally
```

---

## Troubleshooting

### "Contract address not found"
- **Solution**: Check that `NEXT_PUBLIC_CONTRACT_ADDRESS` is set in `frontend/.env.local`
- Redeploy contract and update address

### "Web3 Storage token missing"
- **Solution**: Check that `NEXT_PUBLIC_WEB3_STORAGE_TOKEN` is in `frontend/.env.local`
- Go to https://web3.storage to generate token

### "User denied transaction signature"
- **Solution**: Accept MetaMask popup when uploading or sharing files
- Transaction won't proceed without your signature

### "Sepolia RPC URL failed"
- **Solution**: Check your `SEPOLIA_RPC_URL` in `smart-contracts/.env`
- Verify Alchemy API key is valid
- Ensure test ETH in account for gas fees

### "MetaMask network not found"
- **Solution**: Add Sepolia network to MetaMask:
  - Settings → Networks → Add Network
  - Name: `Sepolia`
  - RPC URL: `https://eth-sepolia.g.alchemy.com/v2/your_key`
  - Chain ID: `11155111`
  - Currency: `ETH`

### "No test ETH in account"
- **Solution**: Get faucet funds from https://sepoliafaucet.com
- Or request from https://www.infura.io/faucet/sepolia

### "File upload slow"
- **Solution**: Normal for first upload to IPFS (can take 10-30 seconds)
- Check browser console for Web3.Storage upload progress

---

## Development Workflow

### Making Changes to Smart Contract
1. Edit `smart-contracts/contracts/FileRegistry.sol`
2. Run `npx hardhat compile` to check syntax
3. Run `npx hardhat test` to verify changes
4. Redeploy: `npx hardhat run scripts/deploy.ts --network sepolia`
5. Update `NEXT_PUBLIC_CONTRACT_ADDRESS` in frontend if address changed

### Making Changes to Frontend
1. Edit files in `frontend/src/`
2. Dev server auto-reloads on save
3. Check browser console for errors
4. No redeploy needed during development

### Testing Locally
1. Start Hardhat node: `npx hardhat node`
2. Deploy to localhost: `npx hardhat run scripts/deploy.ts --network localhost`
3. Start frontend: `npm run dev`
4. Test with local accounts provided by Hardhat
5. No real ETH or API keys needed!

---

## Production Deployment

### Backend (Smart Contract)
Already deployed to Sepolia testnet. For mainnet:
1. Create `.env` with mainnet RPC URL and key
2. Uncomment mainnet network in `hardhat.config.ts`
3. Deploy: `npx hardhat run scripts/deploy.ts --network mainnet`
4. Update contract address in frontend

### Frontend (Next.js)
1. Build: `npm run build`
2. Deploy to Vercel, Netlify, or your hosting:
   - ```bash
     npm run build
     npm run start
     ```
3. Set environment variables in hosting platform dashboard
4. Domain will serve your DApp

---

## Next Steps

1. ✅ Install dependencies
2. ✅ Configure environment variables
3. ✅ Deploy smart contract
4. ✅ Start frontend
5. 📚 Read [HOW_IT_WORKS.md](./HOW_IT_WORKS.md) for architecture details
6. 🧪 Experiment with uploading and sharing files
7. 📝 Customize UI in `frontend/src/app/`
8. 🔒 Consider adding client-side encryption for privacy

---

## Support & Resources

- **Hardhat Docs**: https://hardhat.org/docs
- **ethers.js**: https://docs.ethers.org/v6/
- **Web3.Storage**: https://web3.storage/docs/
- **Next.js**: https://nextjs.org/docs
- **Solidity**: https://docs.soliditylang.org/
- **Ethereum Sepolia Faucet**: https://sepoliafaucet.com

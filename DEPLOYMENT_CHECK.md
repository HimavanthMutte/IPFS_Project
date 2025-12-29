# Contract Deployment Check

## Error: BAD_DATA / Could not decode result

This error means the contract address in your `.env.local` doesn't match a deployed contract with the expected ABI.

### Quick Fix Steps:

1. **Check your contract address:**
   ```bash
   # In frontend/.env.local
   NEXT_PUBLIC_CONTRACT_ADDRESS=0x...
   ```

2. **Verify the contract is deployed:**
   - If using Hardhat localhost, check the deployment output
   - If using testnet, verify on Etherscan

3. **Redeploy the contract:**
   ```bash
   cd smart-contracts
   npx hardhat run scripts/deploy.ts --network localhost
   # or
   npx hardhat run scripts/deploy.ts --network sepolia
   ```

4. **Update .env.local with the new address:**
   ```env
   NEXT_PUBLIC_CONTRACT_ADDRESS=<new-deployed-address>
   ```

5. **Restart the frontend:**
   ```bash
   cd frontend
   npm run dev
   ```

### Common Issues:

- **Wrong network:** Contract deployed on localhost but frontend connecting to Sepolia (or vice versa)
- **Old contract:** Using an old contract address that doesn't have the new functions
- **Wrong address:** Typo in the contract address
- **Contract not deployed:** Contract was never deployed to that address

### Verify Contract:

You can verify the contract exists by checking the browser console. The app now checks if a contract exists at the address before trying to call it.





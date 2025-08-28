# Complete Steps to Deploy VaultFactory and Call Create Method

## ✅ Step 1: Environment Setup

1. **Install dependencies using Yarn** (not npm):
   ```bash
   cd /Users/sarveshagarwal/Desktop/gluex/balancer-v3-monorepo
   yarn install
   ```

2. **Compile contracts**:
   ```bash
   cd pkg/vault
   yarn compile
   ```

## ✅ Step 2: Deploy VaultFactory

### Option A: Use the Complete Deployment Script (Recommended)

Run the complete deployment script that handles everything:

```bash
npx hardhat run scripts/deploy-vault-factory-v2.ts --network hardhat
```

This script will:
1. Deploy BasicAuthorizer
2. Compute creation code hashes for Vault, VaultExtension, and VaultAdmin
3. Deploy VaultFactory with all required parameters
4. Calculate target vault address using a random salt
5. Deploy ProtocolFeeController with the correct vault address
6. Call the create method to deploy the vault
7. Verify the deployment

### Option B: Manual Deployment

If you prefer to deploy manually, follow these steps:

#### 2.1 Deploy BasicAuthorizer
```typescript
const BasicAuthorizerMock = await ethers.getContractFactory('BasicAuthorizerMock');
const authorizer = await BasicAuthorizerMock.deploy();
```

#### 2.2 Compute Creation Code Hashes
```typescript
const Vault = await ethers.getContractFactory('Vault');
const VaultExtension = await ethers.getContractFactory('VaultExtension');
const VaultAdmin = await ethers.getContractFactory('VaultAdmin');

const vaultCreationCodeHash = ethers.keccak256(Vault.bytecode);
const vaultExtensionCreationCodeHash = ethers.keccak256(VaultExtension.bytecode);
const vaultAdminCreationCodeHash = ethers.keccak256(VaultAdmin.bytecode);
```

#### 2.3 Deploy VaultFactory
```typescript
const VaultFactory = await ethers.getContractFactory('VaultFactory');

const pauseWindowDuration = 90 * 24 * 60 * 60; // 90 days
const bufferPeriodDuration = 30 * 24 * 60 * 60; // 30 days
const minTradeAmount = ethers.parseEther('0.001'); // 1e6 in wei
const minWrapAmount = ethers.parseEther('0.000001'); // 1e3 in wei

const vaultFactory = await VaultFactory.deploy(
  await authorizer.getAddress(),
  pauseWindowDuration,
  bufferPeriodDuration,
  minTradeAmount,
  minWrapAmount,
  vaultCreationCodeHash,
  vaultExtensionCreationCodeHash,
  vaultAdminCreationCodeHash
);
```

## ✅ Step 3: Call the Create Method

### Option A: Use the Complete Script (Already Done)

The `deploy-vault-factory-v2.ts` script already calls the create method.

### Option B: Call Create Method Manually

#### 3.1 Generate Salt and Calculate Target Address
```typescript
const salt = ethers.randomBytes(32);
const targetVaultAddress = await vaultFactory.getDeploymentAddress(salt);
```

#### 3.2 Deploy ProtocolFeeController
```typescript
const ProtocolFeeController = await ethers.getContractFactory('ProtocolFeeController');
const protocolFeeController = await ProtocolFeeController.deploy(
  targetVaultAddress, // Use the calculated vault address
  0, // protocol fee percentage
  0  // swap fee percentage
);
```

#### 3.3 Call Create Method
```typescript
const tx = await vaultFactory.create(
  salt,
  targetVaultAddress,
  await protocolFeeController.getAddress(),
  Vault.bytecode,
  VaultExtension.bytecode,
  VaultAdmin.bytecode
);
await tx.wait();
```

## ✅ Step 4: Verify Deployment

```typescript
// Check if vault was deployed
const isDeployed = await vaultFactory.isDeployed(targetVaultAddress);
console.log('Vault deployment verified:', isDeployed);

// Get deployed contracts
const vaultExtension = await vaultFactory.deployedVaultExtensions(targetVaultAddress);
const vaultAdmin = await vaultFactory.deployedVaultAdmins(targetVaultAddress);

// Interact with the vault
const vault = await ethers.getContractAt('IVault', targetVaultAddress);
const vaultAuthorizer = await vault.getAuthorizer();
const pauseState = await vault.getVaultPausedState();
```

## ✅ Step 5: Create Additional Vaults

To create additional vaults using the same VaultFactory:

### Option A: Use the Create Script
1. Update `create-vault.ts` with your deployed addresses:
   ```typescript
   const VAULT_FACTORY_ADDRESS = '0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512';
   const PROTOCOL_FEE_CONTROLLER_ADDRESS = '0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0';
   ```

2. Run the script:
   ```bash
   npx hardhat run scripts/create-vault.ts --network hardhat
   ```

### Option B: Manual Creation
```typescript
// Generate new salt (must be unique)
const newSalt = ethers.randomBytes(32);
const newTargetAddress = await vaultFactory.getDeploymentAddress(newSalt);

// Deploy new ProtocolFeeController for this vault
const newProtocolFeeController = await ProtocolFeeController.deploy(
  newTargetAddress,
  0,
  0
);

// Call create method
await vaultFactory.create(
  newSalt,
  newTargetAddress,
  await newProtocolFeeController.getAddress(),
  Vault.bytecode,
  VaultExtension.bytecode,
  VaultAdmin.bytecode
);
```

## 📋 Important Notes

1. **Salt Uniqueness**: Each salt can only be used once per VaultFactory
2. **ProtocolFeeController**: Must be deployed with the correct vault address
3. **Authorization**: Only the VaultFactory owner can call create
4. **Address Verification**: The target address must match the salt calculation
5. **Bytecode Verification**: The factory verifies bytecode hashes

## 🔧 Troubleshooting

- **"VaultAddressMismatch"**: Check that target address matches salt calculation
- **"InvalidBytecode"**: Ensure you're using the correct contract bytecode
- **"VaultAlreadyDeployed"**: Use a different salt
- **"InvalidProtocolFeeController"**: Ensure ProtocolFeeController address is not zero
- **"OwnableUnauthorizedAccount"**: Only factory owner can call create

## 📊 Example Output

```
=== DEPLOYMENT SUMMARY ===
VaultFactory: 0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512
BasicAuthorizer: 0x5FbDB2315678afecb367f032d93F642f64180aa3
ProtocolFeeController: 0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0
Target Vault Address: 0x40A16BC501059bd38cACA92fDeC8D9b9134Ab818
Salt: [99, 207, 218, 74, 148, 250, 56, 48, ...]
```

## 🚀 Next Steps

After successful deployment, you can:
1. Register pools with the vault
2. Configure pool factories
3. Set up liquidity management
4. Configure protocol fees
5. Set up authorization rules

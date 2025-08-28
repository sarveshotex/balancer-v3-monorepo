# VaultFactory Deployment Guide

This guide explains how to deploy the VaultFactory contract and use it to create new vaults.

## Overview

The VaultFactory is a one-off factory contract that deploys the Balancer V3 Vault at specific addresses using CREATE3. It requires several dependencies and follows a specific deployment order.

## Prerequisites

1. **Dependencies**: Make sure you have all dependencies installed using Yarn:
   ```bash
   yarn install
   ```

2. **Compilation**: Compile the contracts:
   ```bash
   yarn compile
   ```

## Deployment Steps

### Step 1: Deploy Dependencies

The VaultFactory requires these contracts to be deployed first:

1. **BasicAuthorizer**: Handles authorization for the vault
2. **ProtocolFeeController**: Manages protocol fees (deployed with the correct vault address)

### Step 2: Deploy VaultFactory

The VaultFactory constructor requires:
- `authorizer`: Address of the BasicAuthorizer
- `pauseWindowDuration`: Duration of the pause window (e.g., 90 days)
- `bufferPeriodDuration`: Duration of the buffer period (e.g., 30 days)
- `minTradeAmount`: Minimum trade amount
- `minWrapAmount`: Minimum wrap amount
- `vaultCreationCodeHash`: Hash of the Vault contract creation code
- `vaultExtensionCreationCodeHash`: Hash of the VaultExtension contract creation code
- `vaultAdminCreationCodeHash`: Hash of the VaultAdmin contract creation code

### Step 3: Call the Create Method

To create a new vault, call the `create` method with:
- `salt`: A unique 32-byte salt for deterministic address generation
- `targetAddress`: The expected vault address (calculated from the salt)
- `protocolFeeController`: Address of the ProtocolFeeController
- `vaultCreationCode`: Full bytecode of the Vault contract
- `vaultExtensionCreationCode`: Full bytecode of the VaultExtension contract
- `vaultAdminCreationCode`: Full bytecode of the VaultAdmin contract

## Scripts

### 1. Complete Deployment Script (`deploy-vault-factory-v2.ts`)

This script performs the complete deployment process:
- Deploys BasicAuthorizer
- Computes creation code hashes
- Deploys VaultFactory
- Calculates target vault address
- Deploys ProtocolFeeController with correct vault address
- Calls create method to deploy the vault

**Usage:**
```bash
npx hardhat run scripts/deploy-vault-factory-v2.ts --network <network>
```

### 2. Vault Creation Script (`create-vault.ts`)

This script demonstrates how to call the create method on an existing VaultFactory.

**Usage:**
1. Update the configuration variables in the script:
   - `VAULT_FACTORY_ADDRESS`: Your deployed VaultFactory address
   - `PROTOCOL_FEE_CONTROLLER_ADDRESS`: Your ProtocolFeeController address

2. Run the script:
   ```bash
   npx hardhat run scripts/create-vault.ts --network <network>
   ```

## Important Notes

1. **ProtocolFeeController**: Must be deployed with the correct vault address. The vault address must be known before deployment.

2. **Salt Uniqueness**: Each salt can only be used once per VaultFactory. Using the same salt twice will revert.

3. **Address Verification**: The `create` method verifies that the target address matches the address calculated from the salt.

4. **Authorization**: Only the owner of the VaultFactory can call the `create` method.

5. **Bytecode Verification**: The factory verifies that the provided bytecode matches the expected hashes.

## Example Parameters

```typescript
const pauseWindowDuration = 90 * 24 * 60 * 60; // 90 days
const bufferPeriodDuration = 30 * 24 * 60 * 60; // 30 days
const minTradeAmount = ethers.parseEther('0.001'); // 1e6 in wei
const minWrapAmount = ethers.parseEther('0.000001'); // 1e3 in wei
```

## Verification

After deployment, you can verify:
- The vault was deployed at the expected address
- The VaultExtension and VaultAdmin were deployed
- The vault is properly configured with the correct authorizer and pause settings

## Troubleshooting

1. **"VaultAddressMismatch"**: The target address doesn't match the address calculated from the salt
2. **"InvalidBytecode"**: The provided bytecode doesn't match the expected hashes
3. **"VaultAlreadyDeployed"**: The target address has already been used
4. **"InvalidProtocolFeeController"**: The ProtocolFeeController address is zero
5. **"OwnableUnauthorizedAccount"**: Only the factory owner can call create

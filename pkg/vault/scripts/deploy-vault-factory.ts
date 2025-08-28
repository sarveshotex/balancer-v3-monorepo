import { ethers } from 'hardhat';
import { Contract } from 'ethers';

async function main() {
  console.log('Starting VaultFactory deployment...');

  // Get signers
  const [deployer] = await ethers.getSigners();
  console.log('Deployer address:', deployer.address);

  // Step 1: Deploy BasicAuthorizer (required for VaultFactory)
  console.log('\n1. Deploying BasicAuthorizer...');
  const BasicAuthorizerMock = await ethers.getContractFactory('BasicAuthorizerMock');
  const authorizer = await BasicAuthorizerMock.deploy();
  await authorizer.waitForDeployment();
  console.log('BasicAuthorizer deployed at:', await authorizer.getAddress());

  // Step 2: Deploy ProtocolFeeController (required for vault creation)
  console.log('\n2. Deploying ProtocolFeeController...');
  const ProtocolFeeController = await ethers.getContractFactory('ProtocolFeeController');
  
  // We'll use a placeholder address for now, will be updated after vault deployment
  const placeholderVaultAddress = ethers.ZeroAddress;
  const protocolFeeController = await ProtocolFeeController.deploy(
    placeholderVaultAddress,
    0, // protocol fee percentage
    0  // swap fee percentage
  );
  await protocolFeeController.waitForDeployment();
  console.log('ProtocolFeeController deployed at:', await protocolFeeController.getAddress());

  // Step 3: Get creation code hashes for the contracts
  console.log('\n3. Computing creation code hashes...');
  
  const Vault = await ethers.getContractFactory('Vault');
  const VaultExtension = await ethers.getContractFactory('VaultExtension');
  const VaultAdmin = await ethers.getContractFactory('VaultAdmin');
  
  const vaultCreationCodeHash = ethers.keccak256(Vault.bytecode);
  const vaultExtensionCreationCodeHash = ethers.keccak256(VaultExtension.bytecode);
  const vaultAdminCreationCodeHash = ethers.keccak256(VaultAdmin.bytecode);
  
  console.log('Vault creation code hash:', vaultCreationCodeHash);
  console.log('VaultExtension creation code hash:', vaultExtensionCreationCodeHash);
  console.log('VaultAdmin creation code hash:', vaultAdminCreationCodeHash);

  // Step 4: Deploy VaultFactory
  console.log('\n4. Deploying VaultFactory...');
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
  await vaultFactory.waitForDeployment();
  console.log('VaultFactory deployed at:', await vaultFactory.getAddress());

  // Step 5: Generate a salt and calculate target vault address
  console.log('\n5. Calculating target vault address...');
  const salt = ethers.randomBytes(32);
  const targetVaultAddress = await vaultFactory.getDeploymentAddress(salt);
  console.log('Salt:', salt);
  console.log('Target vault address:', targetVaultAddress);

  // Step 6: Update ProtocolFeeController with the correct vault address
  console.log('\n6. Updating ProtocolFeeController with correct vault address...');
  // Note: In a real deployment, you would need to redeploy the ProtocolFeeController
  // with the correct vault address, or use a different approach
  
  // Step 7: Call the create method to deploy the vault
  console.log('\n7. Calling VaultFactory.create() to deploy vault...');
  
  try {
    const tx = await vaultFactory.create(
      salt,
      targetVaultAddress,
      await protocolFeeController.getAddress(),
      Vault.bytecode,
      VaultExtension.bytecode,
      VaultAdmin.bytecode
    );
    
    console.log('Vault creation transaction hash:', tx.hash);
    await tx.wait();
    console.log('Vault created successfully!');
    
    // Verify the vault was deployed
    const isDeployed = await vaultFactory.isDeployed(targetVaultAddress);
    console.log('Vault deployment verified:', isDeployed);
    
    if (isDeployed) {
      const vaultExtension = await vaultFactory.deployedVaultExtensions(targetVaultAddress);
      const vaultAdmin = await vaultFactory.deployedVaultAdmins(targetVaultAddress);
      console.log('Deployed VaultExtension at:', vaultExtension);
      console.log('Deployed VaultAdmin at:', vaultAdmin);
    }
    
  } catch (error) {
    console.error('Error creating vault:', error);
  }

  console.log('\nDeployment completed!');
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

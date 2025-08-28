import { ethers } from 'hardhat';

async function main() {
  console.log('Starting VaultFactory deployment (v2)...');

  // Get signers
  const [deployer] = await ethers.getSigners();
  console.log('Deployer address:', deployer.address);

  // Step 1: Deploy BasicAuthorizer (required for VaultFactory)
  console.log('\n1. Deploying BasicAuthorizer...');
  const BasicAuthorizerMock = await ethers.getContractFactory('BasicAuthorizerMock');
  const authorizer = await BasicAuthorizerMock.deploy();
  await authorizer.waitForDeployment();
  console.log('BasicAuthorizer deployed at:', await authorizer.getAddress());

  // Step 2: Get creation code hashes for the contracts
  console.log('\n2. Computing creation code hashes...');
  
  const Vault = await ethers.getContractFactory('Vault');
  const VaultExtension = await ethers.getContractFactory('VaultExtension');
  const VaultAdmin = await ethers.getContractFactory('VaultAdmin');
  
  const vaultCreationCodeHash = ethers.keccak256(Vault.bytecode);
  const vaultExtensionCreationCodeHash = ethers.keccak256(VaultExtension.bytecode);
  const vaultAdminCreationCodeHash = ethers.keccak256(VaultAdmin.bytecode);
  
  console.log('Vault creation code hash:', vaultCreationCodeHash);
  console.log('VaultExtension creation code hash:', vaultExtensionCreationCodeHash);
  console.log('VaultAdmin creation code hash:', vaultAdminCreationCodeHash);

  // Step 3: Deploy VaultFactory
  console.log('\n3. Deploying VaultFactory...');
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

  // Step 4: Generate a salt and calculate target vault address
  console.log('\n4. Calculating target vault address...');
  const salt = ethers.randomBytes(32);
  const targetVaultAddress = await vaultFactory.getDeploymentAddress(salt);
  console.log('Salt:', salt);
  console.log('Target vault address:', targetVaultAddress);

  // Step 5: Deploy ProtocolFeeController with the correct vault address
  console.log('\n5. Deploying ProtocolFeeController with correct vault address...');
  const ProtocolFeeController = await ethers.getContractFactory('ProtocolFeeController');
  
  const protocolFeeController = await ProtocolFeeController.deploy(
    targetVaultAddress, // Use the calculated vault address
    0, // protocol fee percentage
    0  // swap fee percentage
  );
  await protocolFeeController.waitForDeployment();
  console.log('ProtocolFeeController deployed at:', await protocolFeeController.getAddress());
  
  // Step 6: Call the create method to deploy the vault
  console.log('\n6. Calling VaultFactory.create() to deploy vault...');
  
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
      
      // Try to interact with the deployed vault
      const vault = await ethers.getContractAt('IVault', targetVaultAddress);
      const vaultAuthorizer = await vault.getAuthorizer();
      console.log('Vault authorizer:', vaultAuthorizer);
      
      const pauseState = await vault.getVaultPausedState();
      console.log('Vault pause state:', {
        isPaused: pauseState[0],
        pauseWindowEndTime: pauseState[1],
        bufferWindowEndTime: pauseState[2]
      });
    }
    
  } catch (error) {
    console.error('Error creating vault:', error);
    console.error('Error details:', error.message);
  }

  console.log('\nDeployment completed!');
  
  // Summary
  console.log('\n=== DEPLOYMENT SUMMARY ===');
  console.log('VaultFactory:', await vaultFactory.getAddress());
  console.log('BasicAuthorizer:', await authorizer.getAddress());
  console.log('ProtocolFeeController:', await protocolFeeController.getAddress());
  console.log('Target Vault Address:', targetVaultAddress);
  console.log('Salt:', salt);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

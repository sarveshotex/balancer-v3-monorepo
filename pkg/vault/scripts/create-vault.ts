import { ethers } from 'hardhat';

async function main() {
  console.log('Creating a new vault using VaultFactory...');

  // Configuration - you'll need to update these values
  const VAULT_FACTORY_ADDRESS = '0x...'; // Replace with your deployed VaultFactory address
  const PROTOCOL_FEE_CONTROLLER_ADDRESS = '0x...'; // Replace with your ProtocolFeeController address
  
  // Get signers
  const [deployer] = await ethers.getSigners();
  console.log('Deployer address:', deployer.address);

  // Step 1: Get contract instances
  console.log('\n1. Getting contract instances...');
  const vaultFactory = await ethers.getContractAt('VaultFactory', VAULT_FACTORY_ADDRESS);
  console.log('VaultFactory instance created');

  // Step 2: Get creation code for the contracts
  console.log('\n2. Getting creation code...');
  const Vault = await ethers.getContractFactory('Vault');
  const VaultExtension = await ethers.getContractFactory('VaultExtension');
  const VaultAdmin = await ethers.getContractFactory('VaultAdmin');
  
  console.log('Contract factories created');

  // Step 3: Generate a salt and calculate target vault address
  console.log('\n3. Calculating target vault address...');
  const salt = ethers.randomBytes(32);
  const targetVaultAddress = await vaultFactory.getDeploymentAddress(salt);
  console.log('Salt:', salt);
  console.log('Target vault address:', targetVaultAddress);

  // Step 4: Call the create method to deploy the vault
  console.log('\n4. Calling VaultFactory.create() to deploy vault...');
  
  try {
    const tx = await vaultFactory.create(
      salt,
      targetVaultAddress,
      PROTOCOL_FEE_CONTROLLER_ADDRESS,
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

  console.log('\nVault creation completed!');
  console.log('\n=== SUMMARY ===');
  console.log('VaultFactory:', VAULT_FACTORY_ADDRESS);
  console.log('Target Vault Address:', targetVaultAddress);
  console.log('Salt:', salt);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

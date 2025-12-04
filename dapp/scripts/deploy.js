const { ethers } = require("hardhat");

async function main() {
    console.log("📦 Deploying CertificateRegistry...");

    const Registry = await ethers.getContractFactory("CertificateRegistry");
    const registry = await Registry.deploy();

    // Ethers v6: .deployed() yerine waitForDeployment()
    await registry.waitForDeployment();

    const address = await registry.getAddress();
    console.log("✅ CertificateRegistry deployed at:", address);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});


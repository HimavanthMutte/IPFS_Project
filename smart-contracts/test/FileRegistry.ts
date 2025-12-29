import { expect } from "chai";
import { ethers } from "hardhat";

describe("FileRegistry", () => {
  async function deployFixture() {
    const [owner, alice, bob] = await ethers.getSigners();
    const FileRegistry = await ethers.getContractFactory("FileRegistry");
    const registry = await FileRegistry.deploy();
    await registry.waitForDeployment();

    return { registry, owner, alice, bob };
  }

  it("uploads and stores metadata", async () => {
    const { registry, owner } = await deployFixture();

    const tx = await registry
      .connect(owner)
      .uploadFile("cid-123", "report.pdf", false);
    const receipt = await tx.wait();

    const event = receipt!.logs?.find(
      (log) => log.fragment?.name === "FileUploaded"
    );
    expect(event?.args?.fileId).to.equal(1n);

    const [cid, name, fileOwner, isPublic, uploadedAt, shared] =
      await registry.getFile(1);
    expect(cid).to.equal("cid-123");
    expect(name).to.equal("report.pdf");
    expect(fileOwner).to.equal(owner.address);
    expect(isPublic).to.equal(false);
    expect(uploadedAt).to.be.gt(0);
    expect(shared.length).to.equal(0);

    const myFiles = await registry.getMyFiles();
    expect(myFiles.map((id: bigint) => id)).to.deep.equal([1n]);
  });

  it("enforces access control for private files", async () => {
    const { registry, owner, alice } = await deployFixture();
    await registry.connect(owner).uploadFile("cid-123", "report.pdf", false);

    await expect(registry.connect(alice).getFile(1)).to.be.revertedWith(
      "Caller is not authorized to read"
    );
    expect(await registry.hasAccess(1, alice.address)).to.equal(false);
  });

  it("grants and revokes access", async () => {
    const { registry, owner, alice } = await deployFixture();
    await registry.connect(owner).uploadFile("cid-123", "report.pdf", false);

    await registry.connect(owner).grantAccess(1, alice.address);
    expect(await registry.hasAccess(1, alice.address)).to.equal(true);

    const file = await registry.connect(alice).getFile(1);
    expect(file[0]).to.equal("cid-123");

    await registry.connect(owner).revokeAccess(1, alice.address);
    expect(await registry.hasAccess(1, alice.address)).to.equal(false);
    await expect(registry.connect(alice).getFile(1)).to.be.revertedWith(
      "Caller is not authorized to read"
    );
  });

  it("supports public toggle", async () => {
    const { registry, owner, bob } = await deployFixture();
    await registry.connect(owner).uploadFile("cid-123", "report.pdf", false);
    await registry.connect(owner).setPublic(1, true);

    const [, , , isPublic] = await registry.getFile(1);
    expect(isPublic).to.equal(true);

    const canRead = await registry.connect(bob).getFile(1);
    expect(canRead[0]).to.equal("cid-123");
  });

  it("tracks shared files correctly", async () => {
    const { registry, owner, alice } = await deployFixture();
    await registry.connect(owner).uploadFile("cid-123", "report.pdf", false);
    
    const sharedBefore = await registry.connect(alice).getSharedWithMe();
    expect(sharedBefore.length).to.equal(0);

    await registry.connect(owner).grantAccess(1, alice.address);
    
    const sharedAfter = await registry.connect(alice).getSharedWithMe();
    expect(sharedAfter.length).to.equal(1);
    expect(sharedAfter[0]).to.equal(1n);

    await registry.connect(owner).revokeAccess(1, alice.address);
    
    const sharedAfterRevoke = await registry.connect(alice).getSharedWithMe();
    expect(sharedAfterRevoke.length).to.equal(0);
  });
});



"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { ethers, type Eip1193Provider } from "ethers";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Check,
  Download,
  Link2,
  Lock,
  Moon,
  Share,
  Shield,
  Sun,
  Upload,
  Wallet,
  X,
  User,
} from "lucide-react";
import { initCyberAnimations } from "./animations";

type StoredFile = {
  id: bigint;
  cid: string;
  name: string;
  owner: string;
  isPublic: boolean;
  uploadedAt: number;
  sharedWith: string[];
  isOwner: boolean; // Whether current user owns this file
};

const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "";
const WEB3_STORAGE_TOKEN = process.env.NEXT_PUBLIC_WEB3_STORAGE_TOKEN || "";
const IPFS_GATEWAY = "https://dweb.link/ipfs/";

const CONTRACT_ABI = [
  "function uploadFile(string cid, string name, bool isPublic) returns (uint256)",
  "function grantAccess(uint256 fileId, address grantee)",
  "function revokeAccess(uint256 fileId, address grantee)",
  "function setPublic(uint256 fileId, bool isPublic)",
  "function getFile(uint256 fileId) view returns (string cid, string name, address owner, bool isPublic, uint256 uploadedAt, address[] sharedWith)",
  "function getMyFiles() view returns (uint256[] memory)",
  "function getSharedWithMe() view returns (uint256[] memory)",
  "function hasAccess(uint256 fileId, address user) view returns (bool)",
];

const getErrorMessage = (error: unknown) => {
  if (typeof error === "string") return error;
  if (error && typeof error === "object") {
    const maybeError = error as { 
      message?: string; 
      reason?: string;
      code?: string | number;
      data?: { message?: string };
    };
    
    // Handle transaction revert reasons
    if (maybeError.reason) return maybeError.reason;
    if (maybeError.data?.message) return maybeError.data.message;
    if (maybeError.message) {
      // Extract user-friendly error messages
      const msg = maybeError.message;
      if (msg.includes("user rejected")) return "Transaction rejected";
      if (msg.includes("insufficient funds")) return "Insufficient funds";
      if (msg.includes("nonce")) return "Transaction nonce error";
      if (msg.includes("revert")) {
        // Try to extract revert reason
        const revertMatch = msg.match(/revert\s+(.+)/i);
        if (revertMatch) return revertMatch[1];
        return "Transaction reverted";
      }
      return msg;
    }
  }
  return "Unexpected error occurred";
};

interface MetaMaskProvider extends Eip1193Provider {
  on: (event: string, handler: (accounts: string[]) => void) => void;
  removeListener: (event: string, handler: (accounts: string[]) => void) => void;
}

declare global {
  interface Window {
    ethereum?: MetaMaskProvider;
  }
}

const uploadToPinata = async (file: File): Promise<string> => {
  const jwt = process.env.NEXT_PUBLIC_PINATA_JWT;
  if (!jwt) throw new Error("Missing Pinata JWT");

  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${jwt}`,
    },
    body: formData,
  });

  if (!res.ok) {
    const msg = await res.text();
    throw new Error(`Pinata upload failed: ${msg}`);
  }

  const json = await res.json();
  return json.IpfsHash; // Return the CID
};


export default function Home() {
  const [address, setAddress] = useState<string>("");
  const [status, setStatus] = useState<string>("");
  const [files, setFiles] = useState<StoredFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [shareTargets, setShareTargets] = useState<Record<string, string>>({});
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [uiTheme, setUiTheme] = useState<"cyberpunk" | "glassmorphism">("cyberpunk");

  const providerRef = useRef<ethers.BrowserProvider | null>(null);
  const contractRef = useRef<ethers.Contract | null>(null);

  const shortAddr = (value: string) =>
    value ? `${value.slice(0, 6)}...${value.slice(-4)}` : "";

  const fetchFiles = useCallback(async () => {
    if (!contractRef.current || !address) {
      console.log("fetchFiles: Missing contract or address", { contract: !!contractRef.current, address });
      return;
    }
    setLoadingFiles(true);
    try {
      // Fetch owned files with better error handling
      let ownedIds: bigint[] = [];
      try {
        ownedIds = await contractRef.current.getMyFiles();
        console.log("Owned files:", ownedIds);
      } catch (err) {
        const errorMsg = getErrorMessage(err);
        console.error("getMyFiles error:", err);
        if (errorMsg.includes("BAD_DATA") || errorMsg.includes("decode")) {
          setStatus("Contract ABI mismatch. Please check contract address or redeploy.");
          setLoadingFiles(false);
          return;
        }
        throw err;
      }
      
      // Try to fetch shared files (might fail if contract doesn't have this function)
      let sharedIds: bigint[] = [];
      try {
        sharedIds = await contractRef.current.getSharedWithMe();
        console.log("Shared files:", sharedIds);
      } catch (err) {
        // Contract might not have getSharedWithMe() if not redeployed
        console.warn("getSharedWithMe() not available, using owned files only:", err);
        sharedIds = [];
      }
      
      // Combine and deduplicate file IDs
      const allIds = new Set<bigint>();
      ownedIds.forEach(id => allIds.add(id));
      sharedIds.forEach(id => allIds.add(id));
      
      console.log("Total unique files:", allIds.size);
      
      if (allIds.size === 0) {
        setFiles([]);
        setStatus("No files found");
        setLoadingFiles(false);
        return;
      }
      
      const results = await Promise.all(
        Array.from(allIds).map(async (id) => {
          try {
            const data = await contractRef.current!.getFile(id);
            const [cid, name, owner, publicFlag, uploadedAt, sharedWith] = data;
            const isOwner = owner.toLowerCase() === address.toLowerCase();
            return {
              id,
              cid,
              name,
              owner,
              isPublic: publicFlag,
              uploadedAt: Number(uploadedAt),
              sharedWith,
              isOwner,
            } as StoredFile;
          } catch (err) {
            // Skip files we don't have access to
            console.warn(`Failed to fetch file ${id}:`, err);
            return null;
          }
        })
      );
      
      const validFiles = results.filter((f): f is StoredFile => f !== null);
      console.log("Valid files loaded:", validFiles.length);
      setFiles(validFiles.sort((a, b) => Number(b.id - a.id)));
      setStatus(validFiles.length > 0 ? "" : "No files found");
    } catch (err) {
      const errorMsg = getErrorMessage(err);
      console.error("fetchFiles error:", err);
      if (errorMsg.includes("BAD_DATA") || errorMsg.includes("decode")) {
        setStatus("Contract ABI mismatch. Please verify contract address matches deployed contract.");
      } else {
        setStatus(`Failed to load files: ${errorMsg}`);
      }
      // Don't clear files on error, keep existing ones
    } finally {
      setLoadingFiles(false);
    }
  }, [address]);

  const loadContract = useCallback(async () => {
    if (!window.ethereum) {
      setStatus("MetaMask not detected");
      return;
    }
    if (!CONTRACT_ADDRESS) {
      setStatus("Set NEXT_PUBLIC_CONTRACT_ADDRESS to continue");
      return;
    }

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      providerRef.current = provider;
      
      // Verify contract exists at address
      const code = await provider.getCode(CONTRACT_ADDRESS);
      if (!code || code === "0x" || code === "0x0") {
        const shortAddr = `${CONTRACT_ADDRESS.substring(0, 8)}...${CONTRACT_ADDRESS.slice(-6)}`;
        setStatus(`No contract found at ${shortAddr}. Please deploy the contract first.`);
        contractRef.current = null;
        return;
      }
      
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
      
      // Test if contract has the expected function by calling it
      try {
        const testResult = await contract.getMyFiles();
        // If we get here, the function exists and works
        console.log("Contract validation passed, getMyFiles returned:", testResult);
      } catch (testErr: any) {
        console.error("Contract function test failed:", testErr);
        const errorMsg = getErrorMessage(testErr);
        const shortAddr = `${CONTRACT_ADDRESS.substring(0, 8)}...${CONTRACT_ADDRESS.slice(-6)}`;
        
        if (errorMsg.includes("BAD_DATA") || errorMsg.includes("decode") || testErr?.code === "BAD_DATA") {
          setStatus(`Contract ABI mismatch at ${shortAddr}. The contract doesn't have getMyFiles(). Please redeploy the contract or check the address.`);
        } else {
          setStatus(`Contract validation failed at ${shortAddr}: ${errorMsg}`);
        }
        contractRef.current = null;
        return;
      }
      
      contractRef.current = contract;
      setStatus("Connected");
      await fetchFiles();
    } catch (err) {
      console.error("loadContract error:", err);
      setStatus(`Failed to load contract: ${getErrorMessage(err)}`);
      contractRef.current = null;
    }
  }, [fetchFiles]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const savedTheme = localStorage.getItem("colorMode") as "dark" | "light" | null;
    const savedUiTheme = localStorage.getItem("uiTheme") as "cyberpunk" | "glassmorphism" | null;
    const initialTheme = savedTheme || "dark";
    const initialUiTheme = savedUiTheme || "cyberpunk";
    setTheme(initialTheme);
    setUiTheme(initialUiTheme);
    document.documentElement.setAttribute("data-theme", initialUiTheme);
    document.documentElement.setAttribute("data-color-mode", initialTheme);
    document.body.setAttribute("data-theme", initialUiTheme);
    document.body.setAttribute("data-color-mode", initialTheme);
    initCyberAnimations();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!window.ethereum) return;

    const handler = (accs: string[]) => {
      if (accs.length) {
        setAddress(accs[0]);
        loadContract();
      } else {
        setAddress("");
        setFiles([]);
      }
    };

    window.ethereum.on("accountsChanged", handler);
    return () => {
      window.ethereum?.removeListener("accountsChanged", handler);
    };
  }, [loadContract]);

  const toggleTheme = () => {
    const newTheme = theme === "dark" ? "light" : "dark";
    setTheme(newTheme);
    localStorage.setItem("colorMode", newTheme);
    document.documentElement.setAttribute("data-color-mode", newTheme);
    document.body.setAttribute("data-color-mode", newTheme);
  };

  const toggleUiTheme = () => {
    const newUiTheme = uiTheme === "cyberpunk" ? "glassmorphism" : "cyberpunk";
    setUiTheme(newUiTheme);
    localStorage.setItem("uiTheme", newUiTheme);
    document.documentElement.setAttribute("data-theme", newUiTheme);
    document.body.setAttribute("data-theme", newUiTheme);
  };

  const connectWallet = async () => {
    if (!window.ethereum) {
      setStatus("Install MetaMask to continue");
      return;
    }
    try {
      setStatus("Connecting wallet...");
      const provider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await provider.send("eth_requestAccounts", []);
      if (!accounts || accounts.length === 0) {
        setStatus("No accounts found");
        return;
      }
      setAddress(accounts[0]);
      console.log("Connected wallet address:", accounts[0]);
      await loadContract();
    } catch (err) {
      console.error("Connect wallet error:", err);
      setStatus(getErrorMessage(err));
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || !contractRef.current) {
      setStatus("Pick a file and connect wallet");
      return;
    }
    if (!process.env.NEXT_PUBLIC_PINATA_JWT) {
      setStatus("Missing Pinata JWT in .env");
      return;
    }
    if (!address) {
      setStatus("Please connect your wallet first");
      return;
    }

    setUploading(true);
    setStatus("Uploading to IPFS...");
    setUploadProgress(0);

    try {
      // Re-check contract reference before upload
      if (!contractRef.current) {
        await loadContract();
        if (!contractRef.current) {
          throw new Error("Contract not connected. Please reconnect wallet.");
        }
      }

      const cid = await uploadToPinata(selectedFile);
      setUploadProgress(60);

      setStatus("Pushing metadata on-chain...");
      const tx = await contractRef.current.uploadFile(
        cid,
        fileName || selectedFile.name,
        isPublic
      );
      
      setStatus("Waiting for transaction confirmation...");
      const receipt = await tx.wait();
      
      if (!receipt || receipt.status !== 1) {
        throw new Error("Transaction failed");
      }
      
      setStatus("File uploaded successfully!");
      setSelectedFile(null);
      setFileName("");
      setIsPublic(false);
      
      // Wait a bit for blockchain state to update
      await new Promise(resolve => setTimeout(resolve, 1000));
      await fetchFiles();
    } catch (err) {
      console.error("Upload error:", err);
      setStatus(getErrorMessage(err));
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const isValidAddress = (addr: string): boolean => {
    try {
      return ethers.isAddress(addr);
    } catch {
      return false;
    }
  };

  const handleShare = async (fileId: bigint) => {
    const fileIdStr = fileId.toString();
    const shareTarget = shareTargets[fileIdStr]?.trim();
    if (!shareTarget) {
      setStatus("Please enter an address");
      return;
    }
    if (!isValidAddress(shareTarget)) {
      setStatus("Invalid Ethereum address");
      return;
    }
    if (shareTarget.toLowerCase() === address?.toLowerCase()) {
      setStatus("Cannot share with yourself");
      return;
    }
    if (!contractRef.current) {
      setStatus("Contract not connected. Please reconnect wallet.");
      return;
    }
    
    try {
      setStatus("Granting access...");
      const tx = await contractRef.current.grantAccess(fileId, shareTarget);
      setStatus("Waiting for confirmation...");
      const receipt = await tx.wait();
      
      if (!receipt || receipt.status !== 1) {
        throw new Error("Transaction failed");
      }
      
      setShareTargets((prev) => {
        const next = { ...prev };
        delete next[fileIdStr];
        return next;
      });
      
      // Wait a bit for blockchain state to update
      await new Promise(resolve => setTimeout(resolve, 1000));
      await fetchFiles();
      setStatus("Access granted successfully");
    } catch (err) {
      console.error("Share error:", err);
      setStatus(getErrorMessage(err));
    }
  };

  const handleRevokeAccess = async (fileId: bigint, grantee: string) => {
    if (!isValidAddress(grantee)) {
      setStatus("Invalid address");
      return;
    }
    if (!contractRef.current) {
      setStatus("Contract not connected. Please reconnect wallet.");
      return;
    }
    
    try {
      setStatus("Revoking access...");
      const tx = await contractRef.current.revokeAccess(fileId, grantee);
      setStatus("Waiting for confirmation...");
      const receipt = await tx.wait();
      
      if (!receipt || receipt.status !== 1) {
        throw new Error("Transaction failed");
      }
      
      // Wait a bit for blockchain state to update
      await new Promise(resolve => setTimeout(resolve, 1000));
      await fetchFiles();
      setStatus("Access revoked successfully");
    } catch (err) {
      console.error("Revoke error:", err);
      setStatus(getErrorMessage(err));
    }
  };

  const handleTogglePublic = async (fileId: bigint, next: boolean) => {
    if (!contractRef.current) {
      setStatus("Contract not connected. Please reconnect wallet.");
      return;
    }
    
    try {
      setStatus(next ? "Making file public..." : "Making file private...");
      const tx = await contractRef.current.setPublic(fileId, next);
      setStatus("Waiting for confirmation...");
      const receipt = await tx.wait();
      
      if (!receipt || receipt.status !== 1) {
        throw new Error("Transaction failed");
      }
      
      // Wait a bit for blockchain state to update
      await new Promise(resolve => setTimeout(resolve, 1000));
      await fetchFiles();
      setStatus(next ? "File is now public" : "File is now private");
    } catch (err) {
      console.error("Toggle public error:", err);
      setStatus(getErrorMessage(err));
    }
  };

  const fileCards = files.map((file, index) => (
    <motion.div
      key={file.id.toString()}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      whileHover={{ y: -2 }}
      className="cyber-card p-5 flex flex-col gap-3 fade-in-up"
      style={{ animationDelay: `${index * 0.1}s` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <p className="text-xs text-[#6B6B8F] font-mono">#{file.id.toString()}</p>
            {file.isOwner ? (
              <span className="cyber-badge text-[10px] px-2 py-0.5 bg-[#00FFFF]/20 text-[#00FFFF] border border-[#00FFFF]/30">
                OWNED
              </span>
            ) : (
              <span className="cyber-badge text-[10px] px-2 py-0.5 bg-[#39FF14]/20 text-[#39FF14] border border-[#39FF14]/30">
                SHARED
              </span>
            )}
          </div>
          <p className="text-base font-bold text-[#00FFFF] truncate glitch-on-load">{file.name}</p>
          {!file.isOwner && (
            <p className="text-xs text-[#6B6B8F] mt-1 font-mono">
              Owner: {shortAddr(file.owner)}
            </p>
          )}
        </div>
        <span className={`cyber-badge ${file.isPublic ? "cyber-badge-success" : ""} shrink-0`}>
          {file.isPublic ? "PUBLIC" : "PRIVATE"}
        </span>
      </div>

      <div className="cyber-divider"></div>

      <p className="text-xs text-[#6B6B8F] break-all line-clamp-1 font-mono">CID: {file.cid}</p>
      <p className="text-xs text-[#6B6B8F] font-mono">
        {new Date(file.uploadedAt * 1000).toLocaleString()}
      </p>

      {file.isOwner && file.sharedWith.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-[#6B6B8F] font-mono">Shared with:</p>
          <div className="flex flex-wrap gap-2 text-xs">
            {file.sharedWith.map((addr) => (
              <div key={addr} className="flex items-center gap-1 cyber-badge text-[10px] px-2 py-1">
                <User size={10} />
                <span>{shortAddr(addr)}</span>
                <button
                  onClick={() => handleRevokeAccess(file.id, addr)}
                  className="ml-1 hover:text-red-400 transition-colors"
                  title="Revoke access"
                >
                  <X size={10} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
          <a
          className="cyber-button flex items-center justify-center gap-1.5 px-3 py-2 text-xs"
          href={`${IPFS_GATEWAY}${file.cid}`}
            target="_blank"
          rel="noreferrer"
        >
          <Download size={12} /> DOWNLOAD
        </a>
        {file.isOwner && (
          <button
            onClick={() => handleTogglePublic(file.id, !file.isPublic)}
            className="cyber-button flex items-center justify-center gap-1.5 px-3 py-2 text-xs"
          >
            {file.isPublic ? <Lock size={12} /> : <Shield size={12} />}
            {file.isPublic ? "PRIVATE" : "PUBLIC"}
          </button>
        )}
      </div>

      {file.isOwner && (
        <div className="flex flex-col gap-2 pt-2">
          <div className="cyber-divider"></div>
          <div className="flex items-center gap-2">
            <input
              value={shareTargets[file.id.toString()] || ""}
              onChange={(e) => setShareTargets((prev) => ({
                ...prev,
                [file.id.toString()]: e.target.value
              }))}
              placeholder="0x address to share"
              className="cyber-input flex-1 px-3 py-2 text-xs font-mono"
            />
            <button
              onClick={() => handleShare(file.id)}
              className="cyber-button cyber-button-primary px-3 py-2 text-xs shrink-0 flex items-center gap-1"
            >
              <Share size={12} />
              SHARE
            </button>
          </div>
        </div>
      )}
    </motion.div>
  ));

  return (
    <main className="min-h-screen px-6 py-8 relative z-10">
      <div className="mx-auto flex max-w-7xl flex-col gap-8">
        <header className="cyber-container p-6 fade-in-up">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <p className={`text-xs uppercase tracking-[0.3em] mb-2 ${uiTheme === "cyberpunk" ? "text-[#00CFFF] font-mono" : "text-[#6366F1] font-semibold"}`}>
                {uiTheme === "cyberpunk" ? "[DECENTRALIZED VAULT]" : "DECENTRALIZED VAULT"}
              </p>
              <h1 className="cyber-title text-4xl md:text-5xl mb-3">
                IPFS + ETHEREUM STORAGE
              </h1>
              <p className={`text-sm ${uiTheme === "cyberpunk" ? "text-[#A0A0FF] font-mono" : "text-[#9CA3AF]"}`}>
                Upload → IPFS → Blockchain → Share
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={toggleUiTheme}
                className="cyber-button px-4 py-2 relative group flex items-center justify-center w-10 h-10"
                aria-label="Switch UI theme"
                title={`Current: ${uiTheme === "cyberpunk" ? "Cyberpunk" : "Glassmorphism"}`}
              >
                {uiTheme === "cyberpunk" ? (
                  <span className="text-base">⚡</span>
                ) : (
                  <span className="text-base">✨</span>
                )}
                <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-black/90 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                  {uiTheme === "cyberpunk" ? "Switch to Glassmorphism" : "Switch to Cyberpunk"}
                </span>
              </button>
              <button
                onClick={toggleTheme}
                className="cyber-button px-4 py-2 flex items-center justify-center w-10 h-10"
                aria-label="Toggle dark/light mode"
                title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              >
                {theme === "dark" ? (
                  <Moon 
                    size={20} 
                    className="text-current" 
                    strokeWidth={2}
                    fill="none"
                    stroke="currentColor"
                  />
                ) : (
                  <Sun 
                    size={20} 
                    className="text-current" 
                    strokeWidth={2}
                    fill="none"
                    stroke="currentColor"
                  />
                )}
              </button>
              <div className="cyber-container px-4 py-2 text-sm font-mono">
                {address ? (
                  <span className={`flex items-center gap-2 ${uiTheme === "cyberpunk" ? "text-[#00FFFF]" : "text-[#6366F1]"}`}>
                    <Wallet size={16} />
                    {shortAddr(address)}
                  </span>
                ) : (
                  <span className={uiTheme === "cyberpunk" ? "text-[#6B6B8F]" : "text-[#9CA3AF]"}>
                    {uiTheme === "cyberpunk" ? "NOT CONNECTED" : "Not Connected"}
                  </span>
                )}
              </div>
              <button
                onClick={connectWallet}
                className="cyber-button cyber-button-primary px-5 py-2 text-sm"
              >
                {address ? "RECONNECT" : "CONNECT WALLET"}
              </button>
            </div>
          </div>
              {status && (
            <div className={`cyber-status mt-4 text-sm ${uiTheme === "cyberpunk" ? "font-mono text-[#00FFFF]" : "text-[#6366F1]"}`}>
              {status}
            </div>
          )}
        </header>

        <section className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="cyber-container p-6 fade-in-up stagger-1"
          >
            <div className="flex items-center gap-4 mb-6">
              <div className="cyber-container p-3 border-[#00FFFF]">
                <Upload className="text-[#00FFFF]" size={24} />
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-[#6B6B8F] font-mono">UPLOAD MODULE</p>
                <h3 className="text-xl font-bold text-[#00FFFF] mt-1">FILE → IPFS → CHAIN</h3>
              </div>
            </div>

            <div className="space-y-4">
              <label className="block text-xs uppercase tracking-wider text-[#A0A0FF] font-mono">
                SELECT FILE
              </label>
              <div className="cyber-container p-4 border-dashed">
              <input
  type="file"
  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
  className="
    w-full text-sm text-[#00FFFF]
    file:bg-[#1A1A1F] file:text-[#A8A8C5]
    file:border file:border-[#00FFFF]/30
    file:mr-4 file:px-4 file:py-2
    file:cursor-pointer
  "
/>


              </div>

              <input
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder="DISPLAY NAME (OPTIONAL)"
                className="cyber-input w-full px-4 py-3 text-sm font-mono"
              />

              <label className="flex items-center gap-3 text-sm text-[#A0A0FF] font-mono cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="w-4 h-4 accent-[#00FFFF] cursor-pointer"
                />
                MAKE FILE PUBLIC
              </label>

              <button
                disabled={uploading || !selectedFile || !address}
                onClick={handleUpload}
                className="cyber-button cyber-button-primary w-full flex items-center justify-center gap-2 px-4 py-3 text-sm font-bold disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <ArrowRight size={16} />
                {uploading ? "UPLOADING..." : "UPLOAD & SAVE"}
              </button>

              {uploading && (
                <div className="cyber-progress mt-4" style={{ "--progress": `${Math.min(100, uploadProgress)}%` } as React.CSSProperties}>
                  <div
                    className="h-full bg-gradient-to-r from-[#00FFFF] to-[#39FF14]"
                    style={{ width: `${Math.min(100, uploadProgress)}%` }}
                  />
                </div>
              )}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0, transition: { delay: 0.1 } }}
            className="cyber-container p-6 fade-in-up stagger-2"
          >
            <div className="flex items-center gap-4 mb-6">
              <div className="cyber-container p-3 border-[#39FF14]">
                <Share className="text-[#39FF14]" size={24} />
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-[#6B6B8F] font-mono">STATUS</p>
                <h3 className="text-xl font-bold text-[#39FF14] mt-1">OWNERSHIP & ACCESS</h3>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="cyber-container p-4">
                <p className="text-xs text-[#6B6B8F] font-mono mb-2">FILES</p>
                <p className="text-3xl font-bold text-[#00FFFF] glitch-on-load">{files.length}</p>
              </div>
              <div className="cyber-container p-4">
                <p className="text-xs text-[#6B6B8F] font-mono mb-2">VISIBILITY</p>
                <p className="text-sm text-[#A0A0FF] font-mono">
                  {files.filter((f) => f.isPublic).length} PUBLIC<br />
                  {files.filter((f) => !f.isPublic).length} PRIVATE
                </p>
              </div>
            </div>
            <div className="cyber-divider"></div>
            <div className="cyber-container p-4 mt-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-mono text-[#39FF14]">
                <Check size={16} />
                CIDs PINNED VIA IPFS
              </div>
              <div className="flex items-center gap-2 text-sm font-mono text-[#00CFFF]">
                <Link2 size={16} />
                ON-CHAIN METADATA
              </div>
            </div>
          </motion.div>
        </section>

        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-[#6B6B8F] font-mono mb-2">FILE ARCHIVE</p>
              <h3 className="cyber-title text-3xl">VAULT DASHBOARD</h3>
            </div>
            <button
              onClick={fetchFiles}
              className="cyber-button px-4 py-2 text-xs"
            >
              REFRESH
            </button>
          </div>
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            <AnimatePresence>
              {loadingFiles ? (
                <div className="md:col-span-2 xl:col-span-3 flex justify-center items-center py-12">
                  <div className="cyber-loader"></div>
                  <span className="ml-4 text-[#00FFFF] font-mono">LOADING FILES...</span>
                </div>
              ) : files.length ? (
                fileCards
              ) : (
                <div className="cyber-container p-8 text-center md:col-span-2 xl:col-span-3">
                  <p className="text-[#6B6B8F] font-mono text-sm">NO FILES DETECTED</p>
                  <p className="text-[#A0A0FF] font-mono text-xs mt-2">UPLOAD TO INITIALIZE VAULT</p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </section>
        </div>
      </main>
  );
}

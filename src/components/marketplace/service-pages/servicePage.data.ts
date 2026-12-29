import type { ToolProfile } from "./types";

/**
 * Product-specific page content, grouped by the real brand values in the
 * marketplace catalogue. Descriptions, features and links come from official
 * tool websites and the reference service pages. No prices or stock data live
 * here: those always come from the service row in Supabase.
 */
export const toolProfiles: Record<string, ToolProfile> = {
  UnlockTool: {
    key: "UnlockTool",
    name: "UnlockTool",
    summary:
      "Instant 6h/12h/24h rentals and official 3, 6, and 12-month licenses for professional phone repair.",
    overview:
      "Unlock Tool is PC software for phone repair and unlocking professionals. It brings together Android and Apple maintenance functions, used according to the model, variant, and support listed by the tool.",
    features: [
      "FRP erasure and factory reset on supported devices.",
      "Flashing and flash backup on certain devices.",
      "Readback functions where supported.",
      "MiCloud-related and bootloader-unlock functions for certain Xiaomi devices.",
      "Apple functions related to Ramdisk startup and selected Hello or FMI OFF scenarios.",
      "Official-site Ramdisk tools and files for iPhone and iPad.",
      "Support varies by model, variant, chipset, and available method.",
    ],
    brands: [
      "Samsung",
      "Xiaomi, Redmi, and POCO",
      "Apple (iPhone and iPad)",
      "Tecno, Infinix, and itel",
      "Oppo and Realme",
      "Vivo",
      "Huawei and Honor",
      "Motorola",
      "Nokia",
    ],
    resources: [
      { label: "Download tool", href: "https://file.unlocktool.net/", kind: "download" },
      { label: "Official download page", href: "https://unlocktool.net/download", kind: "link" },
    ],
    offerLabel: "View all UnlockTool offers (rentals & licenses)",
    searchTerm: "UnlockTool",
  },

  Chimera: {
    key: "Chimera",
    name: "Chimera Tool",
    summary:
      "Official 1-year Basic, Professional, and Premium licenses delivered in minutes.",
    overview:
      "Chimera is professional mobile repair and service software used by technicians and repair businesses. It provides unlocking, repair and software-management functions for a wide range of Android devices. The official tool supports more than 15,000 phone models from over 270 manufacturers with no hardware box needed.",
    features: [
      "Remove FRP locks.",
      "Unlock and relock bootloaders.",
      "Update and install firmware.",
      "Repair IMEI and modem functions.",
      "Read and write certificates.",
      "Read codes and view device information.",
      "Back up and restore data.",
    ],
    brands: [
      "Samsung",
      "Huawei",
      "LG",
      "Xiaomi and Redmi",
      "Vivo",
      "Oppo",
      "Motorola",
      "ZTE",
      "Realme",
      "TCL",
      "Tecno",
      "Lenovo",
      "Honor",
      "Infinix",
      "OnePlus",
      "BLU",
      "ITEL",
      "Hisense",
      "Blackview",
      "Oukitel",
      "Ulefone",
      "Doogee",
      "Nokia",
    ],
    resources: [
      { label: "Download tool", href: "https://chimeratool.com/downloads/latest", kind: "download" },
      { label: "Create an account", href: "https://chimeratool.com/en/signup", kind: "account" },
      { label: "Supported models", href: "https://chimeratool.com/en/models", kind: "link" },
    ],
    offerLabel: "View all Chimera Tool offers (rentals & licenses)",
    searchTerm: "Chimera",
  },

  "DFT Pro": {
    key: "DFT Pro",
    name: "DFT Pro Tool",
    summary:
      "Instant 48h remote rentals plus official DFTPro Tool activations for flashing, repairing and unlocking smartphones.",
    overview:
      "DFTPro Tool is professional service software for flashing, repairing and unlocking smartphones. It supports MediaTek, Qualcomm and Unisoc chipsets, with dedicated workflows for popular Android brands and server-based secure authentication.",
    features: [
      "Flash firmware and repair software issues on supported smartphones.",
      "Work with MediaTek, Qualcomm and Unisoc chipsets.",
      "Service supported Xiaomi, Samsung, Infinix, Tecno, Oppo, Vivo, Huawei and Google Pixel devices.",
      "Reset FRP and run factory reset on supported models.",
      "Manage partitions, read or write firmware and repair IMEI where supported.",
      "Use ADB and EDL workflows with server-based secure authentication.",
      "Check the latest release notes and model support before each operation.",
    ],
    brands: [
      "Xiaomi",
      "Infinix",
      "Tecno",
      "Samsung",
      "Oppo",
      "Vivo",
      "Huawei",
      "Google Pixel",
      "Realme",
      "itel",
      "Motorola",
      "Nokia",
    ],
    resources: [
      { label: "Download tool", href: "https://dftpro.com/#downloads-section", kind: "download" },
      { label: "Release notes", href: "https://www.dftpro.com/news", kind: "link" },
    ],
    offerLabel: "View all DFT Pro Tool offers (rentals & licenses)",
    searchTerm: "DFT",
  },

  TSM: {
    key: "TSM",
    name: "TSM Tool",
    summary:
      "Instant remote rentals and TSM Pro Edition activations for professional Android phone repair.",
    overview:
      "Turbo Service Mobile (TSM) is a Windows phone repair tool for flashing and servicing Android devices. It works across MediaTek, Qualcomm, Unisoc/Spreadtrum, Samsung and Huawei/Honor modes, with a supported-model catalogue covering more than 140 brands.",
    features: [
      "Flash firmware and reset FRP on supported devices.",
      "Work with MediaTek, Qualcomm, Unisoc/Spreadtrum, Samsung and Huawei/Honor modes.",
      "Install and manage phone drivers with the TSM driver installer.",
      "Run factory resets and service supported Android devices.",
      "Use the TSM Pro Edition interface for common service-centre tasks.",
      "Check the official supported models list before starting a job.",
      "Download the latest setup and updates from tsm-tool.com.",
    ],
    brands: [
      "Samsung",
      "Xiaomi",
      "Tecno",
      "Infinix",
      "itel",
      "Oppo",
      "Realme",
      "OnePlus",
      "Vivo",
      "Huawei",
      "Honor",
      "Motorola",
      "Nokia / HMD",
      "LG",
      "Lenovo",
      "Asus",
      "ZTE",
      "Meizu",
    ],
    resources: [
      { label: "Download tool", href: "https://tsm-tool.com/download", kind: "download" },
      { label: "Supported models", href: "https://tsm-tool.com/SupportedModels", kind: "link" },
    ],
    offerLabel: "View all TSM Tool offers (rentals & licenses)",
    searchTerm: "TSM",
  },

  AMT: {
    key: "AMT",
    name: "Android Multi Tool (AMT)",
    summary:
      "Remote AMT access and activations for Android servicing across MediaTek, Qualcomm and Spreadtrum devices.",
    overview:
      "Android Multi Tool (AMT) is a Windows phone repair tool for flashing, unlocking and servicing Android smartphones. It supports operations such as flashing, factory reset, FRP reset and Mi Account removal on compatible MediaTek, Qualcomm and Spreadtrum devices.",
    features: [
      "Flash firmware on supported Android devices.",
      "Reset FRP and perform factory reset on supported models.",
      "Remove Mi Account on supported Xiaomi devices.",
      "Work with MediaTek, Qualcomm and Spreadtrum/Unisoc chipsets.",
      "Use server-authorised operations for supported brands.",
      "Manage partitions and read or write supported device data.",
      "Check the official supported models list before ordering.",
    ],
    brands: [
      "Vivo",
      "Xiaomi",
      "Tecno",
      "Infinix",
      "itel",
      "Realme",
      "Karbonn",
      "Samsung",
      "Oppo",
      "OnePlus",
      "Nokia",
      "Lava",
    ],
    resources: [
      { label: "Download tool", href: "https://androidmultitool.com/", kind: "download" },
      {
        label: "Supported models",
        href: "https://androidmultitool.com/supported_models",
        kind: "link",
      },
    ],
    offerLabel: "View all Android Multi Tool offers (rentals & licenses)",
    searchTerm: "AMT",
  },

  Phoenix: {
    key: "Phoenix",
    name: "Phoenix Service Tool",
    summary:
      "Fast server credits and multi-brand servicing for Samsung, Nokia HMD, OPPO, Realme and OnePlus.",
    overview:
      "Phoenix Service Tool is mobile servicing software for technicians working on phones. It brings together flashing, unlocking and diagnostic functions for multiple brands on a Windows PC.",
    features: [
      "Flash firmware on supported Xiaomi, Nokia, Oppo, OnePlus and Realme devices.",
      "Unlock bootloaders and convert Xiaomi Fastboot to EDL on supported models.",
      "Reset FRP, including Xiaomi FRP through Mi Assistant and EDL.",
      "Reset Mi accounts and back up or restore EFS.",
      "Reset Samsung FRP and accounts in MTP mode.",
      "Perform Nokia HMD factory resets and FRP removal.",
      "View device information and run diagnostics.",
    ],
    brands: [
      "Samsung",
      "Xiaomi",
      "HMD / Nokia",
      "Huawei",
      "Vivo",
      "Transsion (Tecno, Infinix, itel)",
      "Realme",
      "OnePlus",
      "Oppo",
      "Honor",
    ],
    resources: [
      { label: "Download tool", href: "https://www.phoenixservicetool.com/", kind: "download" },
      { label: "Telegram updates", href: "https://t.me/PhoenixServiceToolUpdates", kind: "link" },
    ],
    offerLabel: "View all Phoenix Service Tool offers (rentals & licenses)",
    searchTerm: "Phoenix",
  },

  "053LLM": {
    key: "053LLM",
    name: "053LLM Tool",
    summary: "Credit refills for existing 053LLM Tool accounts.",
    overview:
      "053LLM Tool is PC maintenance software for phone repair technicians. It specialises in devices powered by MediaTek, Spreadtrum (Unisoc) and Samsung Exynos chipsets, with a focus on Transsion devices.",
    features: [
      "Maintenance operations for MediaTek, Spreadtrum (Unisoc) and Samsung Exynos devices.",
      "MDM- and PayJoy-related functions for supported devices.",
      "Anti-Crack .053 operations on relevant devices.",
      "FRP and reset functions.",
      "Flashing tools and RPMB-related operations.",
      "Information-reading and partition-management functions.",
    ],
    brands: ["Tecno", "Infinix", "itel", "Samsung"],
    resources: [
      { label: "Download tool", href: "https://www.053llmtool.com/", kind: "download" },
      { label: "Create an account", href: "https://www.053llmtool.com/register", kind: "account" },
      { label: "Operation status", href: "https://www.053llmtool.com/status", kind: "link" },
    ],
    offerLabel: "View all 053LLM Tool offers (rentals & licenses)",
    searchTerm: "053LLM",
  },

  "MDM Fix": {
    key: "MDM Fix",
    name: "MDM Fix Tool",
    summary: "Instant remote rentals for MDM Fix Tool, an all-in-one Android servicing platform.",
    overview:
      "MDM Fix Tool is an all-in-one solution for smartphone repair and servicing. It supports Android devices powered by MediaTek, Unisoc, Qualcomm, Samsung and more, with tools for repairs, software issues, unlocking and flashing.",
    features: [
      "Service MediaTek, Qualcomm and Unisoc devices.",
      "Use server-side BROM authentication and DA loaders for supported MediaTek chipsets.",
      "Detect Qualcomm firehose loaders for UFS and eMMC devices.",
      "Load Unisoc FDL loaders per model from the server.",
      "Handle device repairs, software issues, unlocking and flashing.",
      "Download the latest Windows build from the official site.",
    ],
    brands: ["Samsung", "MediaTek devices", "Qualcomm devices", "Unisoc devices"],
    resources: [
      { label: "Download tool", href: "https://beta.mdmfixtool.com/download", kind: "download" },
      { label: "Official site", href: "https://beta.mdmfixtool.com/", kind: "link" },
    ],
    offerLabel: "View all MDM Fix Tool offers (rentals & licenses)",
    searchTerm: "MDM Fix",
  },

  Cerberus: {
    key: "Cerberus",
    name: "Cerberus Tool Pro",
    summary:
      "Remote Cerberus Tool Pro rentals for unlocking, flashing and repairing supported devices.",
    overview:
      "Cerberus Tool Pro is an all-in-one mobile repair tool for unlocking, flashing and servicing supported devices. It covers Samsung, Xiaomi, Oppo, Vivo, Tecno, Infinix, Motorola, Nokia, Google Pixel and many other brands in one Windows application.",
    features: [
      "Unlock, flash and repair supported Android devices.",
      "Service Samsung, Xiaomi, Redmi, POCO, Oppo, Realme, OnePlus, Vivo and iQOO devices.",
      "Work with MediaTek, Qualcomm and Spreadtrum platforms.",
      "Remove FRP and service supported locks.",
      "Use one Windows application for multiple repair tasks.",
      "Check model support and operation availability before starting a job.",
      "Activate through an authorised Cerberus partner.",
    ],
    brands: [
      "Samsung",
      "Xiaomi",
      "Redmi",
      "POCO",
      "Oppo",
      "Realme",
      "OnePlus",
      "Vivo",
      "iQOO",
      "Huawei",
      "Tecno",
      "Infinix",
      "Motorola",
      "Nokia",
      "Nothing",
      "Google Pixel",
      "ASUS",
      "Acer",
      "LG",
      "HTC",
      "ZTE",
      "nubia",
      "Lava",
    ],
    resources: [
      { label: "Download tool", href: "https://cerberustoolpro.com/", kind: "download" },
      { label: "Supported models", href: "https://cerberustoolpro.com/models", kind: "link" },
      { label: "Video tutorials", href: "https://cerberustoolpro.com/tutorials", kind: "link" },
    ],
    offerLabel: "View all Cerberus Tool offers (rentals & licenses)",
    searchTerm: "Cerberus",
  },

  Fenix: {
    key: "Fenix",
    name: "Fenix Tool Pro",
    summary: "Official Fenix Tool Pro 12-month activation delivered after payment.",
    overview:
      "Fenix Tool Pro is a GSM service tool for phone repair, software servicing and unlocking supported mobile devices. The official application runs on 64-bit Windows 10 and Windows 11.",
    features: [
      "Repair software and unlock supported mobile devices.",
      "Use a Windows 10/11 64-bit application.",
      "Access official updates and support downloads.",
      "Choose monthly or annual activation through official channels.",
      "Install required drivers before use.",
      "Confirm supported models and operations with the tool before ordering.",
    ],
    brands: ["Android devices", "GSM mobile phones (model support varies)"],
    resources: [
      { label: "Download tool", href: "https://www.fenixtoolpro.com/download", kind: "download" },
      { label: "Official site", href: "https://www.fenixtoolpro.com/", kind: "link" },
    ],
    offerLabel: "View all Fenix Tool offers (rentals & licenses)",
    searchTerm: "Fenix",
  },

  IAPro: {
    key: "IAPro",
    name: "iAPro Tools",
    summary:
      "iAPro Erase Passcode license for supported iPhone and iPad devices on iOS 18 to 27.x.",
    overview:
      "iAPro Tools provides software and service tools for Apple devices, including the iAPro V1.1 Erase Passcode Mac tool for supported passcode-locked iPhone and iPad models on iOS 18 and later. The license is registered with the device serial or MAC details requested at checkout.",
    features: [
      "Erase passcode lock on supported iPhone and iPad devices.",
      "Works on the iOS 18 to 27.x range listed by the official tool.",
      "Supports the iPhone and iPad models listed in the official iAPro release notes.",
      "Uses device serial or MAC details for license registration.",
      "Download the tool and follow the official Mac installation steps.",
      "Use this service only for devices you own or are authorized to service.",
    ],
    brands: [
      "Apple iPhone",
      "Apple iPad (Pro, Air, mini and standard models listed by iAPro)",
    ],
    resources: [
      { label: "Tool download link", href: "https://bit.ly/4pzO1sg", kind: "download" },
      { label: "Official site", href: "https://iap.tools/", kind: "link" },
    ],
    offerLabel: "View all iAPro offers (rentals & licenses)",
    searchTerm: "IAPro",
  },

  IEZPro: {
    key: "IEZPro",
    name: "iEZPro",
    summary:
      "Lifetime iEZPro Eraser license for A17 devices from iPhone 15 Pro to 17 Pro Max.",
    overview:
      "iEZPro develops Windows and Mac tools for Apple device servicing, including bypass, passcode, Hello screen and MDM functions. This lifetime license is registered for the A17 device range listed in the service name.",
    features: [
      "Lifetime license registered to a device serial.",
      "Covers the A17 range from iPhone 15 Pro to 17 Pro Max.",
      "Part of the iEZPro Apple servicing tool family.",
      "Download the latest tool from the official iEZPro download centre.",
      "Check model, chip and iOS support before ordering.",
      "Follow the official iEZPro setup and driver instructions.",
    ],
    brands: ["Apple iPhone (A17 / 15 Pro to 17 Pro Max)"],
    resources: [
      { label: "Download tool", href: "https://iezpro.com/downloads.php", kind: "download" },
      { label: "Official site", href: "https://iezpro.com/", kind: "link" },
    ],
    offerLabel: "View all iEZPro offers (rentals & licenses)",
    searchTerm: "IEZPro",
  },

  OTIX: {
    key: "OTIX",
    name: "OTIX Tools",
    summary: "Lifetime OTIX Eraser Pro license for supported iPhone and iPad devices.",
    overview:
      "OTIX builds unlocking tools for Apple devices and other platforms, with tools for iCloud, passcode, MDM, OpenMenu and more. OTIX Eraser Pro is an iPhone and iPad servicing tool available through the official OTIX download centre.",
    features: [
      "Lifetime license for OTIX Eraser Pro on supported iPhone and iPad devices.",
      "Part of the OTIX device servicing tool family.",
      "Download tools from the official OTIX download centre.",
      "Confirm iOS/iPadOS and model support before ordering.",
      "Review OTIX release notes for the latest firmware support.",
      "Follow the setup instructions in the official download centre.",
    ],
    brands: ["Apple iPhone", "Apple iPad"],
    resources: [
      { label: "Download tool", href: "https://otix.tools/download/", kind: "download" },
      { label: "Official site", href: "https://www.otix.tools/", kind: "link" },
    ],
    offerLabel: "View all OTIX offers (rentals & licenses)",
    searchTerm: "OTIX",
  },

  "EFT Pro": {
    key: "EFT Pro",
    name: "EFT Pro",
    summary:
      "Instant remote EFT Pro access for supported Samsung, Xiaomi, Huawei, Apple and Android devices.",
    overview:
      "EFT Pro is a mobile service tool for unlocking, flashing and repairing supported devices. It works across Qualcomm, MediaTek, Spreadtrum, Rockchip, Allwinner and Kirin platforms, plus Samsung, Xiaomi, Huawei/Honor and Apple devices.",
    features: [
      "Reset FRP, remove screen locks and manage MDM on supported devices.",
      "Flash firmware and service Samsung, Xiaomi, Huawei/Honor and other Android devices.",
      "Work with Qualcomm, MediaTek, Spreadtrum, Rockchip, Allwinner and Kirin platforms.",
      "Use ADB, Fastboot, BROM, EDL, Download and META mode operations where supported.",
      "Service Apple activation, MDM, passcode and Hello screen functions where supported.",
      "Back up, restore and manage device data on supported models.",
      "Check updates and supported features before starting a repair.",
    ],
    brands: [
      "Samsung",
      "Xiaomi / Redmi / POCO",
      "Huawei",
      "Honor",
      "Apple / iPhone / iPad",
      "Tecno",
      "Infinix",
      "itel",
      "Oppo",
      "Vivo",
      "Realme",
      "Motorola",
      "Nokia",
      "Alcatel",
      "LG",
      "OnePlus",
    ],
    resources: [
      { label: "Download tool", href: "https://eftprodongle.com/download-setup", kind: "download" },
      { label: "Features", href: "https://eftprodongle.com/features", kind: "link" },
    ],
    offerLabel: "View all EFT Pro offers (rentals & licenses)",
    searchTerm: "EFT",
  },

  IMEI: {
    key: "IMEI",
    name: "IMEI / SN Service",
    summary:
      "IMEI and serial-number services for supported devices. Eligibility is checked before processing.",
    overview:
      "Some services in this category are delivered by IMEI or serial number. Submit the exact device identifier and any details requested. Our team checks compatibility and eligibility before processing the order.",
    features: [
      "Service is delivered using the device IMEI or serial number.",
      "Dial *#06# on the device to find its IMEI.",
      "Check the exact model, carrier and eligibility before ordering.",
      "Use this service only for devices you own or are authorized to service.",
      "Order progress and updates appear in your TECHFIX UNLOCKER HUB account.",
      "Our support team contacts you if more details are needed.",
    ],
    brands: ["Multi-brand IMEI / SN service (eligibility checked)"],
    resources: [],
    offerLabel: "View all IMEI / SN services",
    searchTerm: "IMEI",
  },

  Samsung: {
    key: "Samsung",
    name: "Samsung Services",
    summary:
      "Owner-verified Samsung FRP service and Samsung firmware or combination files where available.",
    overview:
      "Samsung services in this catalogue cover owner-verified FRP service for supported devices and combination or firmware files where available. Compatibility depends on the exact model, firmware and security state.",
    features: [
      "Samsung FRP service for owner-verified devices.",
      "Combination and firmware file access where available.",
      "Check the exact model, CSC and firmware version before ordering.",
      "Use FRP services only for devices you own or are authorized to service.",
      "Our team reviews the order and contacts you if more details are needed.",
      "Download links or file instructions are attached to your order when ready.",
    ],
    brands: ["Samsung Galaxy"],
    resources: [],
    offerLabel: "View all Samsung services",
    searchTerm: "Samsung",
  },

  Xiaomi: {
    key: "Xiaomi",
    name: "Xiaomi Flash Files",
    summary: "Device-specific Xiaomi flash file delivery for supported models.",
    overview:
      "This service provides access to the Xiaomi flash file you request. Compatibility depends on the exact model, codename and firmware version. Our team checks the order before delivery.",
    features: [
      "Device-specific flash file delivery.",
      "Confirm the exact model and codename before ordering.",
      "Tell us the firmware version or region if known.",
      "Our team checks availability before delivery.",
      "File instructions are attached to your order.",
      "Contact support if you need help identifying the file.",
    ],
    brands: ["Xiaomi"],
    resources: [],
    offerLabel: "View all Xiaomi services",
    searchTerm: "Xiaomi",
  },

  Tecno: {
    key: "Tecno",
    name: "Tecno / Infinix Files",
    summary: "Software files for supported Tecno and Infinix models.",
    overview:
      "This service provides software file delivery for supported Tecno and Infinix models. Compatibility depends on the exact model and firmware version.",
    features: [
      "Software file delivery for supported Tecno and Infinix models.",
      "Confirm the exact model and build number before ordering.",
      "Tell us the firmware version or region if known.",
      "Our team checks availability before delivery.",
      "File instructions are attached to your order.",
      "Contact support if you need help identifying the file.",
    ],
    brands: ["Tecno", "Infinix"],
    resources: [],
    offerLabel: "View all Tecno and Infinix services",
    searchTerm: "Tecno",
  },

  Files: {
    key: "Files",
    name: "Software Files",
    summary: "Firmware, combination and software file delivery for supported devices.",
    overview:
      "Software files are supplied for the exact device model and firmware version confirmed by our team. Check the service name and compatibility details before ordering.",
    features: [
      "Firmware and software file delivery for supported models.",
      "Confirm the exact model and build number before ordering.",
      "Tell us the firmware version or region if known.",
      "Our team checks availability before delivery.",
      "File instructions are attached to your order.",
      "Contact support if you need help identifying the file.",
    ],
    brands: ["Samsung", "Xiaomi", "Tecno", "Infinix"],
    resources: [],
    offerLabel: "View all file services",
    searchTerm: "firmware",
  },
};

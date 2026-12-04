import { jsPDF } from "jspdf";

export const buildCertificatePDFDoc = (cert) => {
  // Landscape A4: 297mm x 210mm
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = 297;
  const pageHeight = 210;

  // Background subtle off-white
  doc.setFillColor(254, 254, 252);
  doc.rect(0, 0, pageWidth, pageHeight, "F");

  // Outer Border - Royal Indigo
  doc.setDrawColor(67, 56, 202); // #4338CA
  doc.setLineWidth(3);
  doc.rect(10, 10, pageWidth - 20, pageHeight - 20);

  // Inner Accent Border - Vibrant Teal
  doc.setDrawColor(13, 148, 136); // #0D9488
  doc.setLineWidth(0.8);
  doc.rect(14, 14, pageWidth - 28, pageHeight - 28);

  // Corner decorative accents
  const drawCorner = (x, y, angle) => {
    doc.saveGraphicsState();
    doc.setDrawColor(67, 56, 202);
    doc.setLineWidth(1.5);
    // Draw corner brackets
    if (angle === 0) {
      doc.line(x, y, x + 12, y);
      doc.line(x, y, x, y + 12);
    } else if (angle === 90) {
      doc.line(x, y, x - 12, y);
      doc.line(x, y, x, y + 12);
    } else if (angle === 180) {
      doc.line(x, y, x - 12, y);
      doc.line(x, y, x, y - 12);
    } else if (angle === 270) {
      doc.line(x, y, x + 12, y);
      doc.line(x, y, x, y - 12);
    }
    doc.restoreGraphicsState();
  };

  drawCorner(16, 16, 0);
  drawCorner(pageWidth - 16, 16, 90);
  drawCorner(pageWidth - 16, pageHeight - 16, 180);
  drawCorner(16, pageHeight - 16, 270);

  // Platform Seal / Emblem Badge (Top Center)
  doc.setFillColor(67, 56, 202);
  doc.circle(pageWidth / 2, 32, 11, "F");
  doc.setFillColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text("CVP", pageWidth / 2, 35, { align: "center" });

  const orgName = cert.ngoName || "ImpactBridge Partner NGO";
  const activityTitle = cert.eventName || cert.activityName || "Community Volunteering";
  const certTitle = cert.certificateName || "CERTIFICATE OF EXCELLENCE";
  const volName = cert.volunteerName || "Volunteer";
  const hoursVal = cert.totalVerifiedHours ?? cert.totalHours ?? 0;
  const dateVal = cert.completionDate || cert.issueDate || cert.issuedAt || new Date().toISOString();

  // Organization Header
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(100, 116, 139);
  doc.text("COMMUNITY VOLUNTEER PLATFORM & " + orgName.toUpperCase(), pageWidth / 2, 50, {
    align: "center",
  });

  // Certificate Title
  doc.setFont("times", "bold");
  doc.setFontSize(24);
  doc.setTextColor(49, 46, 129);
  doc.text(certTitle.toUpperCase(), pageWidth / 2, 63, { align: "center", maxWidth: 240 });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(13, 148, 136);
  doc.text("FOR EXEMPLARY COMMUNITY SERVICE & SOCIAL IMPACT", pageWidth / 2, 71, {
    align: "center",
  });

  // Presentation Text
  doc.setFont("times", "italic");
  doc.setFontSize(13);
  doc.setTextColor(71, 85, 105);
  doc.text("This official credential certifies that", pageWidth / 2, 85, {
    align: "center",
  });

  // Volunteer Name (Large & Highlighted)
  doc.setFont("times", "bold");
  doc.setFontSize(28);
  doc.setTextColor(49, 46, 129);
  doc.text(volName, pageWidth / 2, 100, { align: "center" });

  // Underline for name
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.5);
  doc.line(pageWidth / 2 - 60, 104, pageWidth / 2 + 60, 104);

  // Description / Activity
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(51, 65, 85);
  doc.text(
    `has successfully completed and demonstrated outstanding civic dedication in`,
    pageWidth / 2,
    115,
    { align: "center" }
  );

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(67, 56, 202);
  doc.text(`"${activityTitle}"`, pageWidth / 2, 124, {
    align: "center",
    maxWidth: 230,
  });

  // Verified Hours and Date Pill
  doc.setFillColor(238, 242, 255); // light indigo bg
  doc.setDrawColor(199, 210, 254);
  doc.roundedRect(pageWidth / 2 - 85, 132, 170, 14, 3, 3, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(49, 46, 129);
  const formattedDate = new Date(dateVal).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const pillText =
    hoursVal > 0
      ? `TOTAL VERIFIED HOURS: ${hoursVal} HOURS   |   DATE: ${formattedDate}`
      : `VERIFIED PARTICIPATION   |   ISSUED: ${formattedDate}`;
  doc.text(pillText, pageWidth / 2, 141, { align: "center" });

  // Signatures Section
  const leftSigX = 55;
  const rightSigX = pageWidth - 55;
  const sigY = 175;

  // Left Signature - NGO Representative
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.5);
  doc.line(leftSigX - 30, sigY, leftSigX + 30, sigY);

  // Simulated handwriting/signature style
  doc.setFont("times", "italic");
  doc.setFontSize(13);
  doc.setTextColor(67, 56, 202);
  doc.text(cert.ngoSignatoryName || "Marcus Thorne", leftSigX, sigY - 3, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text(cert.ngoSignatoryTitle || "Executive Director", leftSigX, sigY + 5, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(orgName, leftSigX, sigY + 9, { align: "center" });

  // Center Official Seal
  doc.setDrawColor(13, 148, 136);
  doc.setLineWidth(1);
  doc.circle(pageWidth / 2, sigY - 2, 12);
  doc.circle(pageWidth / 2, sigY - 2, 10);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(13, 148, 136);
  doc.text("VERIFIED CREDENTIAL", pageWidth / 2, sigY - 4, { align: "center" });
  doc.text("OFFICIAL SEAL", pageWidth / 2, sigY + 1, { align: "center" });

  // Right Signature - Platform Verification Officer
  doc.line(rightSigX - 30, sigY, rightSigX + 30, sigY);
  doc.setFont("times", "italic");
  doc.setFontSize(13);
  doc.setTextColor(67, 56, 202);
  doc.text(cert.issuedBy || "Alexander Vance", rightSigX, sigY - 3, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text("Platform Director", rightSigX, sigY + 5, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text("Community Volunteer Platform", rightSigX, sigY + 9, { align: "center" });

  // Bottom Footer with ID and Verification Code
  doc.setFont("courier", "normal");
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Certificate ID: ${cert.id}  |  Verification Code: ${cert.verificationCode || "VERIFIED"}  |  ImpactBridge Registry`,
    pageWidth / 2,
    196,
    { align: "center" }
  );

  return doc;
};

export const generateCertificatePDF = (cert) => {
  const doc = buildCertificatePDFDoc(cert);
  const volName = cert.volunteerName || "Volunteer";
  // Trigger browser download
  doc.save(`${volName.replace(/\s+/g, "_")}_Certificate_${cert.id}.pdf`);
};

export const getCertificatePDFBlob = (cert) => {
  const doc = buildCertificatePDFDoc(cert);
  return doc.output("blob");
};

/**
 * Downloads an issued certificate as a PDF.
 * If an admin uploaded a PDF/image file to Firebase Storage, attempts to download/convert it to PDF;
 * falls back cleanly to generating the official landscape A4 certificate PDF.
 */
export const downloadCertificateAsPDF = async (cert) => {
  const fileUrl = cert.fileUrl || cert.certificateUrl;
  const safeVolName = (cert.volunteerName || "Volunteer").replace(/\s+/g, "_");
  const targetFilename = `${safeVolName}_Certificate_${cert.id}.pdf`;

  if (fileUrl) {
    try {
      const response = await fetch(fileUrl);
      if (response.ok) {
        const blob = await response.blob();
        if (blob.type === "application/pdf" || fileUrl.toLowerCase().includes(".pdf")) {
          const blobUrl = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = blobUrl;
          link.download = targetFilename;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(blobUrl);
          return;
        }

        if (blob.type.startsWith("image/")) {
          const dataUrl = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
          const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
          const imgFormat = blob.type.includes("png") ? "PNG" : "JPEG";
          doc.addImage(dataUrl, imgFormat, 10, 10, 277, 190);
          doc.save(targetFilename);
          return;
        }
      }
    } catch (err) {
      console.warn("Direct Storage fetch fallback to generated PDF:", err?.message);
    }
  }

  generateCertificatePDF(cert);
};

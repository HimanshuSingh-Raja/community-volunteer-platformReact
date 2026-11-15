import { jsPDF } from "jspdf";
import { Certificate } from "@/types";

export const generateCertificatePDF = (cert: Certificate) => {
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

  // Outer Border - Deep Forest Green
  doc.setDrawColor(15, 81, 50); // #0F5132
  doc.setLineWidth(3);
  doc.rect(10, 10, pageWidth - 20, pageHeight - 20);

  // Inner Accent Border - Soft Orange / Gold
  doc.setDrawColor(234, 88, 12); // #EA580C
  doc.setLineWidth(0.8);
  doc.rect(14, 14, pageWidth - 28, pageHeight - 28);

  // Corner decorative accents
  const drawCorner = (x: number, y: number, angle: number) => {
    doc.saveGraphicsState();
    doc.setDrawColor(15, 81, 50);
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
  doc.setFillColor(15, 81, 50);
  doc.circle(pageWidth / 2, 32, 11, "F");
  doc.setFillColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text("CVP", pageWidth / 2, 35, { align: "center" });

  // Organization Header
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(100, 116, 139);
  doc.text("COMMUNITY VOLUNTEER PLATFORM & " + cert.ngoName.toUpperCase(), pageWidth / 2, 50, {
    align: "center",
  });

  // Certificate Title
  doc.setFont("times", "bold");
  doc.setFontSize(26);
  doc.setTextColor(15, 81, 50);
  doc.text("CERTIFICATE OF EXCELLENCE", pageWidth / 2, 63, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(234, 88, 12);
  doc.text("FOR EXEMPLARY COMMUNITY SERVICE & SOCIAL IMPACT", pageWidth / 2, 70, {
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
  doc.setTextColor(15, 81, 50);
  doc.text(cert.volunteerName, pageWidth / 2, 100, { align: "center" });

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
  doc.setTextColor(15, 81, 50);
  doc.text(`"${cert.activityName}"`, pageWidth / 2, 124, {
    align: "center",
  });

  // Verified Hours and Date Pill
  doc.setFillColor(240, 253, 244); // light green bg
  doc.setDrawColor(187, 247, 208);
  doc.roundedRect(pageWidth / 2 - 80, 132, 160, 14, 3, 3, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 81, 50);
  doc.text(
    `TOTAL VERIFIED HOURS: ${cert.totalVerifiedHours} HOURS   |   COMPLETION DATE: ${new Date(
      cert.completionDate
    ).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`,
    pageWidth / 2,
    141,
    { align: "center" }
  );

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
  doc.setTextColor(15, 81, 50);
  doc.text(cert.ngoSignatoryName || "Marcus Thorne", leftSigX, sigY - 3, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text(cert.ngoSignatoryTitle || "Executive Director", leftSigX, sigY + 5, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(cert.ngoName, leftSigX, sigY + 9, { align: "center" });

  // Center Official Seal
  doc.setDrawColor(234, 88, 12);
  doc.setLineWidth(1);
  doc.circle(pageWidth / 2, sigY - 2, 12);
  doc.circle(pageWidth / 2, sigY - 2, 10);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(234, 88, 12);
  doc.text("VERIFIED CREDENTIAL", pageWidth / 2, sigY - 4, { align: "center" });
  doc.text("OFFICIAL SEAL", pageWidth / 2, sigY + 1, { align: "center" });

  // Right Signature - Platform Verification Officer
  doc.line(rightSigX - 30, sigY, rightSigX + 30, sigY);
  doc.setFont("times", "italic");
  doc.setFontSize(13);
  doc.setTextColor(15, 81, 50);
  doc.text("Alexander Vance", rightSigX, sigY - 3, { align: "center" });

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
    `Certificate ID: ${cert.id}  |  Verification Code: ${cert.verificationCode}  |  Verify online at communityvolunteer.org/verify`,
    pageWidth / 2,
    196,
    { align: "center" }
  );

  // Trigger browser download
  doc.save(`${cert.volunteerName.replace(/\s+/g, "_")}_Certificate_${cert.id}.pdf`);
};

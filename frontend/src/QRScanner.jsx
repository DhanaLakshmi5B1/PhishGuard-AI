
import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import {
  Camera,
  CameraOff,
  ImageUp,
  QrCode,
  ShieldCheck
} from "lucide-react";
import "./QRScanner.css";

function QRScanner({ onURLDetected, onInvalidQR }) {
  const scannerRef = useRef(null);
  const fileInputRef = useRef(null);
  const busyRef = useRef(false);

  const [cameraRunning, setCameraRunning] = useState(false);
  const [message, setMessage] = useState("");
  const [scanning, setScanning] = useState(false);

  // =====================================
  // STOP CAMERA AND CLEANUP
  // =====================================

  const stopCamera = async () => {
    const scanner = scannerRef.current;

    if (scanner) {
      if (scanner.isScanning) {
        await scanner.stop();
      }

      await scanner.clear();
      scannerRef.current = null;
    }

    setCameraRunning(false);
  };

  // =====================================
  // PROCESS DECODED QR CONTENT
  // =====================================

  const processDecodedText = async (decodedText) => {
    setMessage("QR code detected. Checking content...");

    await stopCamera();

    const value = decodedText.trim();

    // Accept only valid HTTP or HTTPS website URLs
    let validURL = false;

    try {
      const parsedURL = new URL(value);

      validURL =
        (parsedURL.protocol === "http:" ||
          parsedURL.protocol === "https:") &&
        Boolean(parsedURL.hostname) &&
        /^https?:\/\//i.test(value);
    } catch {
      validURL = false;
    }

  if (!validURL) {
  onInvalidQR?.();

  setMessage(
    "This QR code does not contain a supported website URL. No payment or link was opened."
  );

  return;
}

    // Wait until the main URL analysis finishes
    await onURLDetected(value);

    // Clear the QR processing message
    setMessage("");
  };

  // =====================================
  // HANDLE CAMERA QR DETECTION
  // =====================================

  const handleDecodedText = async (decodedText) => {
    if (busyRef.current) return;

    busyRef.current = true;
    setScanning(true);

    try {
      await processDecodedText(decodedText);
    } catch (error) {
      console.error("QR processing error:", error);

      setMessage(
        "Unable to process this QR code. Please try again."
      );
    } finally {
      busyRef.current = false;
      setScanning(false);
    }
  };

  // =====================================
  // START CAMERA
  // =====================================

  const startCamera = async () => {
    if (busyRef.current) return;

    busyRef.current = true;
    setScanning(true);
    setMessage("");

    try {
      await stopCamera();

      const scanner = new Html5Qrcode("qr-reader");

      scannerRef.current = scanner;

      await scanner.start(
        {
          facingMode: "environment"
        },
        {
          fps: 10,
          qrbox: {
            width: 250,
            height: 250
          }
        },
        handleDecodedText,
        () => {}
      );

      setCameraRunning(true);
    } catch (error) {
      console.error("Camera startup error:", error);

      setMessage(
        "Camera unavailable. Allow camera permission or upload a QR image."
      );

      try {
        await stopCamera();
      } catch (cleanupError) {
        console.error("Camera cleanup error:", cleanupError);
      }
    } finally {
      busyRef.current = false;
      setScanning(false);
    }
  };

  // =====================================
  // MANUAL CAMERA STOP
  // =====================================

  const handleStopCamera = async () => {
    if (busyRef.current) return;

    busyRef.current = true;
    setScanning(true);

    try {
      await stopCamera();
      setMessage("");
    } catch (error) {
      console.error("Camera stop error:", error);

      setMessage(
        "Unable to stop the camera. Please try again."
      );
    } finally {
      busyRef.current = false;
      setScanning(false);
    }
  };

  // =====================================
  // QR IMAGE UPLOAD
  // =====================================

  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0];

    // Allow the same image to be selected again
    event.target.value = "";

    if (!file || busyRef.current) return;

    busyRef.current = true;
    setScanning(true);
    setMessage("Reading QR image...");

    try {
      await stopCamera();

      const scanner = new Html5Qrcode("qr-reader");

      scannerRef.current = scanner;

      const decodedText = await scanner.scanFile(
        file,
        true
      );

      await processDecodedText(decodedText);
    } catch (error) {
      console.error("QR image scanning error:", error);

      setMessage(
        "Could not process this QR image. Please try another image."
      );

      try {
        await stopCamera();
      } catch (cleanupError) {
        console.error("QR cleanup error:", cleanupError);
      }
    } finally {
      busyRef.current = false;
      setScanning(false);
    }
  };

  // =====================================
  // COMPONENT CLEANUP
  // =====================================

  useEffect(() => {
    return () => {
      const scanner = scannerRef.current;

      if (!scanner) return;

      const cleanup = async () => {
        try {
          if (scanner.isScanning) {
            await scanner.stop();
          }

          await scanner.clear();
        } catch {
          // Ignore cleanup errors during unmount
        }
      };

      cleanup();
    };
  }, []);

  // =====================================
  // QR SCANNER USER INTERFACE
  // =====================================

  return (
    <section className="qr-scanner-section">

      <div className="qr-heading">
        <QrCode size={32} />

        <h2>QR Code Security Scanner</h2>

        <p>
          Scan a QR code to check whether its
          website link is suspicious.
        </p>
      </div>

      <div
        id="qr-reader"
        className="qr-reader"
      ></div>

      <div className="qr-actions">

        {!cameraRunning ? (
          <button
            type="button"
            onClick={startCamera}
            disabled={scanning}
          >
            <Camera size={18} />
            Scan with Camera
          </button>
        ) : (
          <button
            type="button"
            onClick={handleStopCamera}
            disabled={scanning}
          >
            <CameraOff size={18} />
            Stop Camera
          </button>
        )}

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={scanning}
        >
          <ImageUp size={18} />
          Upload QR Image
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={handleImageUpload}
        />

      </div>

      {message && (
        <p
          className="qr-message"
          role="status"
          aria-live="polite"
        >
          {message}
        </p>
      )}

      <p className="qr-note">
        <ShieldCheck size={16} />

        QR links are checked without automatically
        opening the website. Payments are never
        initiated.
      </p>

    </section>
  );
}

export default QRScanner;

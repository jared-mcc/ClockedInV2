import type { CameraType } from "expo-camera";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImageManipulator from "expo-image-manipulator";
import * as MediaLibrary from "expo-media-library";
import { Stack } from "expo-router";
import React, { useRef, useState } from "react";
import {
  Alert,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { Button } from "@/components/ui";
import { Camera as CameraIcon } from "@/components/ui/icons";

const jungleFrame = require("../../../assets/jungle_frame.png");

function usePhotoCapture() {
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const cameraRef = useRef<CameraView>(null);
  const [mediaLibraryPermission, requestMediaLibraryPermission] =
    MediaLibrary.usePermissions();

  const takePicture = async () => {
    if (!cameraRef.current) return;

    try {
      setIsProcessing(true);
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        skipProcessing: false,
      });

      if (!photo) {
        throw new Error("Failed to capture photo");
      }

      const { width: photoWidth, height: photoHeight } = photo;
      const result = await ImageManipulator.manipulateAsync(
        photo.uri,
        [{ resize: { width: photoWidth, height: photoHeight } }],
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG },
      );

      setCapturedPhoto(result.uri);
      setIsProcessing(false);
    } catch (error) {
      console.error("Error taking picture:", error);
      setIsProcessing(false);
      Alert.alert("Error", "Failed to take picture. Please try again.");
    }
  };

  const savePhoto = async () => {
    if (!capturedPhoto) return;

    try {
      if (!mediaLibraryPermission?.granted) {
        const { granted } = await requestMediaLibraryPermission();
        if (!granted) {
          Alert.alert(
            "Permission Required",
            "We need permission to save photos to your gallery.",
          );
          return;
        }
      }

      await MediaLibrary.saveToLibraryAsync(capturedPhoto);
      Alert.alert(
        "Success!",
        "Your jungle adventure photo has been saved to your photo gallery!",
        [
          { text: "Take Another", onPress: () => setCapturedPhoto(null) },
          { text: "OK", style: "default" },
        ],
      );
    } catch (error) {
      console.error("Error saving photo:", error);
      Alert.alert("Error", "Failed to save photo. Please try again.");
    }
  };

  return {
    capturedPhoto,
    setCapturedPhoto,
    isProcessing,
    cameraRef,
    takePicture,
    savePhoto,
  };
}

interface PhotoPreviewProps {
  capturedPhoto: string;
  onRetake: () => void;
  onSave: () => void;
}

function PhotoPreview({ capturedPhoto, onRetake, onSave }: PhotoPreviewProps) {
  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: "Your Jungle Photo" }} />
      <View style={styles.previewContainer}>
        <View style={styles.photoContainer}>
          <Image source={{ uri: capturedPhoto }} style={styles.capturedImage} />
          <Image source={jungleFrame} style={styles.frameOverlay} />
        </View>
        <View style={styles.previewButtons}>
          <Button
            onPress={onRetake}
            label="Retake"
            variant="outline"
            style={styles.actionButton}
          />
          <Button
            onPress={onSave}
            label="Save to Gallery"
            style={styles.actionButton}
          />
        </View>
      </View>
    </View>
  );
}

interface CameraControlsProps {
  isProcessing: boolean;
  onFlip: () => void;
  onCapture: () => void;
}

function CameraControls({
  isProcessing,
  onFlip,
  onCapture,
}: CameraControlsProps) {
  return (
    <View style={styles.cameraControls}>
      <TouchableOpacity style={styles.flipButton} onPress={onFlip}>
        <Text style={styles.flipText}>Flip</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.captureButton,
          isProcessing && styles.captureButtonDisabled,
        ]}
        onPress={onCapture}
        disabled={isProcessing}
      >
        <View style={styles.captureButtonInner}>
          {isProcessing ? (
            <Text style={styles.captureText}>Processing...</Text>
          ) : (
            <CameraIcon color="#fff" />
          )}
        </View>
      </TouchableOpacity>

      <View style={styles.placeholder} />
    </View>
  );
}

export default function PhotoboothScreen() {
  const [facing, setFacing] = useState<CameraType>("back");
  const [permission, requestPermission] = useCameraPermissions();
  const {
    capturedPhoto,
    setCapturedPhoto,
    isProcessing,
    cameraRef,
    takePicture,
    savePhoto,
  } = usePhotoCapture();

  const toggleCameraFacing = () => {
    setFacing((current) => (current === "back" ? "front" : "back"));
  };

  if (!permission) {
    return <View />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ title: "Jungle Photobooth" }} />
        <Text style={styles.message}>
          We need your permission to show the camera
        </Text>
        <Button onPress={requestPermission} label="Grant Camera Permission" />
      </View>
    );
  }

  if (capturedPhoto) {
    return (
      <PhotoPreview
        capturedPhoto={capturedPhoto}
        onRetake={() => setCapturedPhoto(null)}
        onSave={savePhoto}
      />
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: "Jungle Photobooth" }} />
      <View style={styles.cameraContainer}>
        <CameraView
          ref={cameraRef}
          style={styles.camera}
          facing={facing}
          autofocus="on"
        >
          <Image source={jungleFrame} style={styles.cameraFrameOverlay} />
          <CameraControls
            isProcessing={isProcessing}
            onFlip={toggleCameraFacing}
            onCapture={takePicture}
          />
        </CameraView>
      </View>

      <View style={styles.instructionsContainer}>
        <Text style={styles.instructionsText}>
          🌿 Position yourself in the frame and tap the camera button to capture
          your jungle adventure! 🌿
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  message: {
    textAlign: "center",
    paddingBottom: 10,
    color: "#fff",
    fontSize: 16,
  },
  cameraContainer: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  cameraFrameOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: "100%",
    height: "100%",
    resizeMode: "cover",
    zIndex: 1,
  },
  cameraControls: {
    position: "absolute",
    bottom: 50,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 30,
    zIndex: 2,
  },
  flipButton: {
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
  },
  flipText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(255, 255, 255, 0.3)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 4,
    borderColor: "#fff",
  },
  captureButtonDisabled: {
    opacity: 0.5,
  },
  captureButtonInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#41af49",
    justifyContent: "center",
    alignItems: "center",
  },
  captureText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "600",
  },
  placeholder: {
    width: 64,
  },
  instructionsContainer: {
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  instructionsText: {
    color: "#fff",
    textAlign: "center",
    fontSize: 14,
    lineHeight: 20,
  },
  previewContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#000",
  },
  photoContainer: {
    position: "relative",
    width: "90%",
    aspectRatio: 3 / 4,
    marginBottom: 30,
  },
  capturedImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
    borderRadius: 10,
  },
  frameOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    resizeMode: "cover",
    borderRadius: 10,
  },
  previewButtons: {
    flexDirection: "row",
    gap: 15,
  },
  actionButton: {
    minWidth: 120,
  },
});

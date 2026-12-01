"use client";

import { Artist } from "@prisma/client";
import Image from "next/image";
import { useState } from "react";

interface ArtistBasicInfoFormProps {
  artist: Artist;
  formData: {
    name: string;
    genre: string;
    videoUrl: string;
    codePlayer: string;
    urlPlayer: string;
  };
  onChange: (field: string, value: string) => void;
  onImageUrlChange?: (url: string) => void;
}

export const ArtistBasicInfoForm: React.FC<ArtistBasicInfoFormProps> = ({
  artist,
  formData,
  onChange,
  onImageUrlChange,
}) => {
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Vérifier la taille du fichier (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert("L'image est trop grosse (max 5MB). Veuillez la compresser.");
      return;
    }

    try {
      setIsUploadingImage(true);

      // Compresser l'image avant l'upload
      const canvas = document.createElement("canvas");
      const img = document.createElement("img");
      img.onload = async () => {
        // Réduire la taille si nécessaire
        let width = img.width;
        let height = img.height;
        const maxDimension = 1200;

        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, width, height);

        // Convertir en Blob avec compression
        canvas.toBlob(
          async (blob) => {
            if (!blob) {
              alert("Erreur lors de la compression de l'image");
              setIsUploadingImage(false);
              return;
            }

            try {
              const uploadFormData = new FormData();
              uploadFormData.append("file", blob, file.name);

              const response = await fetch("/api/upload", {
                method: "POST",
                body: uploadFormData,
              });

              if (!response.ok) {
                alert("Erreur lors de l'upload de l'image");
                setIsUploadingImage(false);
                return;
              }

              const data = await response.json();
              setUploadedImageUrl(data.url);
              onChange("imageUrl", data.url);
              onImageUrlChange?.(data.url);
            } catch (error) {
              console.error("Upload error:", error);
              alert("Erreur lors de l'upload de l'image");
            } finally {
              setIsUploadingImage(false);
            }
          },
          "image/jpeg",
          0.8 // 80% quality for JPEG
        );
      };
      img.onerror = () => {
        alert("Erreur lors du chargement de l'image");
        setIsUploadingImage(false);
      };
      img.src = URL.createObjectURL(file);
    } catch (error) {
      console.error("Image processing error:", error);
      alert("Erreur lors du traitement de l'image");
      setIsUploadingImage(false);
    }
  };

  return (
    <div className="bg-gray-800 p-6 rounded-lg space-y-4">
      <h2 className="text-2xl font-semibold mb-4">Informations de base</h2>

      {artist.imageUrl && (
        <div className="mb-6">
          <label className="block mb-2 font-semibold">Image actuelle</label>
          <div className="relative w-48 h-48">
            <Image
              src={artist.imageUrl}
              alt={artist.name}
              fill
              className="object-cover rounded-lg"
            />
          </div>
        </div>
      )}

      <div>
        <label className="block mb-2 font-semibold">Nom *</label>
        <input
          type="text"
          name="name"
          value={formData.name}
          onChange={(e) => onChange("name", e.target.value)}
          className="w-full p-3 bg-gray-700 border border-gray-600 rounded"
          required
        />
      </div>

      <div>
        <label className="block mb-2 font-semibold">Genre *</label>
        <input
          type="text"
          name="genre"
          value={formData.genre}
          onChange={(e) => onChange("genre", e.target.value)}
          className="w-full p-3 bg-gray-700 border border-gray-600 rounded"
          required
        />
      </div>

      <div>
        <label className="block mb-2 font-semibold">Nouvelle image</label>
        <input
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          disabled={isUploadingImage}
          className="w-full p-3 bg-gray-700 border border-gray-600 rounded disabled:opacity-50"
        />
        {isUploadingImage && (
          <p className="text-sm text-blue-400 mt-1">Uploading...</p>
        )}
        {uploadedImageUrl && (
          <p className="text-sm text-green-400 mt-1">✓ Image uploadée</p>
        )}
      </div>

      <div>
        <label className="block mb-2 font-semibold">URL Vidéo</label>
        <input
          type="text"
          name="videoUrl"
          value={formData.videoUrl}
          onChange={(e) => onChange("videoUrl", e.target.value)}
          className="w-full p-3 bg-gray-700 border border-gray-600 rounded"
        />
      </div>

      <div>
        <label className="block mb-2 font-semibold">Code Player</label>
        <input
          type="text"
          name="codePlayer"
          value={formData.codePlayer}
          onChange={(e) => onChange("codePlayer", e.target.value)}
          className="w-full p-3 bg-gray-700 border border-gray-600 rounded"
        />
      </div>

      <div>
        <label className="block mb-2 font-semibold">URL Player</label>
        <input
          type="text"
          name="urlPlayer"
          value={formData.urlPlayer}
          onChange={(e) => onChange("urlPlayer", e.target.value)}
          className="w-full p-3 bg-gray-700 border border-gray-600 rounded"
        />
      </div>
    </div>
  );
};

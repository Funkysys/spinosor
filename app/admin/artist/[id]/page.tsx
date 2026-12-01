"use client";

import { createAlbum, updateAlbum } from "@/app/api/albums/albums";
import { deleteArtist, updateArtist } from "@/app/api/artists/artists";
import { ArtistBasicInfoForm } from "@/components/admin/ArtistBasicInfoForm";
import { ArtistBioEditor } from "@/components/admin/ArtistBioEditor";
import { DeleteConfirmModal } from "@/components/admin/DeleteConfirmModal";
import { ExistingAlbumsSection } from "@/components/admin/ExistingAlbumsSection";
import { NewAlbumForm } from "@/components/admin/NewAlbumForm";
import { SocialLinksEditor } from "@/components/admin/SocialLinksEditor";
import { AlbumData } from "@/components/AlbumCreation";
import useProtectedRoute from "@/hooks/useProtectedRoute";
import { Link as LinkType } from "@/types";
import { Album, Artist } from "@prisma/client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

interface ArtistWithAlbums extends Artist {
  albums: Album[];
}

const ArtistEditPage: React.FC = () => {
  const params = useParams();
  const router = useRouter();
  const artistId = params.id as string;

  const [artist, setArtist] = useState<ArtistWithAlbums | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [formKey, setFormKey] = useState(0); // Compteur pour forcer le re-render

  // États d'édition
  const [bio, setBio] = useState("");
  const [links, setLinks] = useState<LinkType[]>([]);
  const [albumFormsUpdate, setAlbumFormsUpdate] = useState<Album[]>([]);
  const [albumFormsCreation, setAlbumFormsCreation] = useState<AlbumData[]>([]);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);

  // États pour les champs du formulaire de base
  const [formData, setFormData] = useState({
    name: "",
    genre: "",
    videoUrl: "",
    codePlayer: "",
    urlPlayer: "",
  });

  const { loading } = useProtectedRoute("ADMIN");

  const fetchArtist = async () => {
    try {
      setIsLoading(true);
      console.log(
        "🔄 [fetchArtist] Début du chargement pour artistId:",
        artistId,
      );

      // Force le rechargement en ajoutant un timestamp
      const timestamp = Date.now();
      const response = await fetch(`/api/artists?t=${timestamp}`, {
        cache: "no-store",
        headers: {
          "Cache-Control": "no-cache, no-store, must-revalidate",
          Pragma: "no-cache",
        },
      });

      if (!response.ok) {
        throw new Error("Impossible de charger les artistes");
      }

      const artists = await response.json();
      console.log(
        "📦 [fetchArtist] Artistes récupérés:",
        artists.length,
        "artistes",
      );

      const foundArtist = artists.find((a: Artist) => a.id === artistId);
      console.log("🎯 [fetchArtist] Artiste trouvé:", foundArtist?.name);
      console.log(
        "📝 [fetchArtist] Bio:",
        foundArtist?.bio?.substring(0, 50) + "...",
      );
      console.log("🔗 [fetchArtist] SocialLinks:", foundArtist?.socialLinks);

      if (!foundArtist) {
        throw new Error("Artiste non trouvé");
      }

      setArtist(foundArtist);

      // Important: mettre à jour les états locaux avec les nouvelles données
      setFormData({
        name: foundArtist.name,
        genre: foundArtist.genre || "",
        videoUrl: foundArtist.videoUrl || "",
        codePlayer: foundArtist.codePlayer || "",
        urlPlayer: foundArtist.urlPlayer || "",
      });
      console.log("📋 [fetchArtist] FormData mis à jour:", foundArtist.name);

      const newBio = foundArtist.bio || "";
      setBio(newBio);
      console.log("✏️ [fetchArtist] Bio mis à jour dans l'état local");

      const parsedLinks = foundArtist.socialLinks
        ? typeof foundArtist.socialLinks === "string"
          ? JSON.parse(foundArtist.socialLinks)
          : foundArtist.socialLinks
        : [];
      setLinks(parsedLinks);
      console.log(
        "🔗 [fetchArtist] Links mis à jour dans l'état local:",
        parsedLinks,
      );

      setAlbumFormsUpdate(foundArtist.albums || []);
      console.log(
        "💿 [fetchArtist] Albums mis à jour:",
        foundArtist.albums?.length || 0,
      );

      // Réinitialiser l'image uploadée
      setUploadedImageUrl(null);

      // Incrémenter la clé pour forcer le re-render du formulaire
      setFormKey((prev) => prev + 1);
      console.log(
        "🔑 [fetchArtist] FormKey incrémenté pour forcer le re-render",
      );
    } catch (error) {
      console.error(
        "❌ [fetchArtist] Erreur lors de la récupération de l'artiste:",
        error,
      );
      toast.error("Impossible de charger l'artiste");
      router.push("/admin/artist");
    } finally {
      setIsLoading(false);
      console.log("✅ [fetchArtist] Chargement terminé");
    }
  };

  useEffect(() => {
    if (artistId) {
      fetchArtist();
    }
  }, [artistId]);

  // Fonction pour compresser une image
  const compressImage = (file: File): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = document.createElement("img");
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement("canvas");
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

          canvas.toBlob(
            (blob) => {
              if (blob) {
                resolve(blob);
              } else {
                reject(new Error("Compression failed"));
              }
            },
            "image/jpeg",
            0.8
          );
        };
        img.onerror = () => reject(new Error("Image load failed"));
      };
      reader.onerror = () => reject(new Error("File read failed"));
    });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!artist) return;

    console.log("💾 [handleSubmit] Début de la sauvegarde");
    console.log(
      "📝 [handleSubmit] Bio actuelle dans l'état:",
      bio.substring(0, 50) + "...",
    );
    console.log("🔗 [handleSubmit] Links actuels dans l'état:", links);

    const name = formData.name;
    const genre = formData.genre;
    const videoUrl = formData.videoUrl;
    const codePlayer = formData.codePlayer;
    const urlPlayer = formData.urlPlayer;

    if (!name?.trim()) {
      toast.error("Le nom de l'artiste est obligatoire");
      return;
    }
    if (!genre?.trim()) {
      toast.error("Le genre est obligatoire");
      return;
    }

    try {
      setIsSaving(true);

      const validUpdatedAlbums = albumFormsUpdate.filter(
        (album) => album.title?.trim() && album.releaseDate && album.imageUrl,
      );

      const validNewAlbums = albumFormsCreation.filter(
        (album) => album.title?.trim() && album.releaseDate && album.imageUrl,
      );

      const submitFormData = new FormData();
      submitFormData.append("name", name);
      submitFormData.append("bio", bio);
      submitFormData.append("socialLinks", JSON.stringify(links));
      submitFormData.append("genre", genre);
      submitFormData.append("videoUrl", videoUrl);
      submitFormData.append("codePlayer", codePlayer);
      submitFormData.append("urlPlayer", urlPlayer);

      // Ajouter l'URL d'image uploadée si elle existe
      if (uploadedImageUrl) {
        submitFormData.append("imageUrl", uploadedImageUrl);
      }

      // Log de débogage pour la taille du payload
      const bioSize = new Blob([bio]).size;
      console.log("📊 [handleSubmit] Taille de la bio:", bioSize, "bytes");
      console.log("📊 [handleSubmit] uploadedImageUrl:", uploadedImageUrl);

      console.log("📤 [handleSubmit] Envoi à updateArtist avec:");
      console.log("  - bio:", bio.substring(0, 50) + "...");
      console.log("  - socialLinks:", JSON.stringify(links));

      const updatedArtist = await updateArtist(
        artist.id,
        submitFormData,
        artist.imageUrl,
      );
      console.log("✅ [handleSubmit] Réponse de updateArtist:", updatedArtist);

      // Mise à jour des albums existants
      for (const album of validUpdatedAlbums) {
        const albumFormData = new FormData();
        albumFormData.append("title", album.title);
        albumFormData.append("releaseDate", album.releaseDate.toISOString());
        albumFormData.append("links", JSON.stringify(album.links || []));

        await updateAlbum(album.id, albumFormData, album.imageUrl);
      }

      // Création des nouveaux albums
      const createdAlbums: Album[] = [];
      for (const album of validNewAlbums) {
        let imageUrl: string | null = null;

        // Si c'est un File object, l'uploader d'abord
        if (album.imageUrl && typeof album.imageUrl === "object" && "size" in album.imageUrl) {
          const file = album.imageUrl as File;
          try {
            // Compresser l'image avant upload
            const compressedBlob = await compressImage(file);
            
            const uploadFormData = new FormData();
            uploadFormData.append("file", compressedBlob, file.name);

            const uploadResponse = await fetch("/api/upload", {
              method: "POST",
              body: uploadFormData,
            });

            if (uploadResponse.ok) {
              const uploadData = await uploadResponse.json();
              imageUrl = uploadData.url;
            } else {
              console.error("Erreur lors de l'upload d'image pour l'album");
              toast.error(`Erreur lors de l'upload d'image pour "${album.title}"`);
              continue;
            }
          } catch (error) {
            console.error("Erreur lors de l'upload d'image:", error);
            toast.error(`Erreur lors de l'upload d'image pour "${album.title}"`);
            continue;
          }
        } else if (typeof album.imageUrl === "string") {
          imageUrl = album.imageUrl;
        }

        const albumFormData = new FormData();
        albumFormData.append("title", album.title);
        albumFormData.append("artistId", artist.id);
        albumFormData.append(
          "releaseDate",
          new Date(album.releaseDate).toISOString(),
        );
        albumFormData.append("imageUrl", imageUrl || "");
        albumFormData.append("links", JSON.stringify(album.links || []));

        const createdAlbumData = await createAlbum(albumFormData);
        
        // Convertir les dates strings en Date objects
        const createdAlbum: Album = {
          ...createdAlbumData,
          createdAt: new Date(createdAlbumData.createdAt as any),
          updatedAt: new Date(createdAlbumData.updatedAt as any),
          releaseDate: new Date(createdAlbumData.releaseDate as any),
        };
        
        createdAlbums.push(createdAlbum);
      }

      toast.success("Artiste mis à jour avec succès !");

      console.log("🔄 [handleSubmit] Albums créés et ajoutés à l'état");
      // Ajouter les albums créés directement à l'état
      setAlbumFormsUpdate((prev) => [...prev, ...createdAlbums]);
      
      // Réinitialiser les formulaires de création
      setAlbumFormsCreation([]);
      setUploadedImageUrl(null);
      console.log("✅ [handleSubmit] Sauvegarde terminée avec succès");
    } catch (error) {
      console.error("❌ [handleSubmit] Erreur lors de la mise à jour:", error);
      toast.error("Une erreur est survenue lors de la mise à jour");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteArtist = async () => {
    if (!artist) return;

    try {
      setIsSaving(true);
      await deleteArtist(artist.id);
      toast.success("Artiste supprimé avec succès");
      router.push("/admin/artist");
    } catch (error) {
      console.error("Erreur lors de la suppression:", error);
      toast.error("Erreur lors de la suppression de l'artiste");
      setIsSaving(false);
    }
  };

  const handleDeleteAlbum = async (album: Album) => {
    try {
      const { deleteAlbum } = await import("@/app/api/albums/albums");
      await deleteAlbum(album);
      toast.success("Album supprimé");
      await fetchArtist();
    } catch (error) {
      console.error("Erreur lors de la suppression de l'album:", error);
      toast.error("Erreur lors de la suppression de l'album");
    }
  };

  const handleUpdateAlbum = (album: Album, index: number) => {
    setAlbumFormsUpdate((prev) =>
      prev.map((a, i) => (i === index ? album : a)),
    );
  };

  if (loading || isLoading) {
    return (
      <div className="min-h-screen bg-perso-bg text-perso-white-one p-6 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-perso-white-one"></div>
      </div>
    );
  }

  if (!artist) {
    return (
      <div className="min-h-screen bg-perso-bg text-perso-white-one p-6">
        <p>Artiste non trouvé</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-5 bg-perso-bg text-perso-white-one">
      <div className="max-w-5xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <button
            onClick={() => router.push("/admin/artist")}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
          >
            ← Retour à la liste
          </button>
          <button
            onClick={() => setDeleteDialogOpen(true)}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
          >
            Supprimer l'artiste
          </button>
        </div>

        <h1 className="text-3xl font-bold mb-6">Éditer : {artist.name}</h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          <ArtistBasicInfoForm
            artist={artist}
            formData={formData}
            onChange={(field, value) =>
              setFormData((prev) => ({ ...prev, [field]: value }))
            }
            onImageUrlChange={setUploadedImageUrl}
          />

          <ArtistBioEditor bio={bio} onBioChange={setBio} />

          <SocialLinksEditor links={links} onLinksChange={setLinks} />

          <ExistingAlbumsSection
            albums={albumFormsUpdate}
            onUpdate={handleUpdateAlbum}
            onDelete={handleDeleteAlbum}
          />

          <div className="bg-gray-800 p-6 rounded-lg">
            <h2 className="text-2xl font-semibold mb-4">Ajouter des albums</h2>
            <NewAlbumForm
              albumForms={albumFormsCreation}
              setAlbumForms={setAlbumFormsCreation}
            />
          </div>

          <div className="flex gap-4 justify-end">
            <button
              type="button"
              onClick={() => router.push("/admin/artist")}
              className="px-6 py-3 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-3 bg-perso-green hover:bg-perso-green/80 rounded-lg transition-colors disabled:opacity-50"
            >
              {isSaving ? "Enregistrement..." : "Enregistrer les modifications"}
            </button>
          </div>
        </form>

        <DeleteConfirmModal
          isOpen={deleteDialogOpen}
          itemName={artist.name}
          onConfirm={handleDeleteArtist}
          onCancel={() => setDeleteDialogOpen(false)}
          isDeleting={isSaving}
        />
      </div>
    </div>
  );
};

export default ArtistEditPage;

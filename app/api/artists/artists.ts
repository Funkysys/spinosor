"use server";
import cloudinary from "@/lib/cloudinary";
import prisma from "@/lib/connect";
import { JsonArray } from "@prisma/client/runtime/library";
import { revalidatePath } from "next/cache";

export const createArtist = async (formData: FormData, link: JsonArray) => {
  try {
    const name = formData.get("name") as string;
    
    // Validation du nom
    if (!name || name.trim().length === 0) {
      throw new Error("Le nom de l'artiste est requis");
    }

    const bio = formData.get("bio") as string | null;
    const genre = formData.get("genre") as string | null;
    const videoUrl = formData.get("videoUrl") as string | null;
    const socialLinks = link;
    const imageFile = formData.get("imageFile") as File | null;
    const codePlayer = formData.get("codePlayer") as string | null;
    const urlPlayer = formData.get("urlPlayer") as string | null;

    let imageUrl = "";

    // Uploader l'image sur Cloudinary
    if (imageFile && imageFile.size > 0) {
      try {
        const base64Data = await imageFile.arrayBuffer();
        const buffer = Buffer.from(base64Data);

        // Utilisation d'une promesse pour l'upload
        const uploadResult = await new Promise<any>((resolve, reject) => {
          const uploadStream = cloudinary.uploader.upload_stream(
            { folder: "artists" },
            (error, result) => {
              if (error) {
                console.error("Erreur Cloudinary:", error);
                reject(new Error(`Cloudinary Upload Error: ${error.message}`));
              } else {
                resolve(result);
              }
            }
          );

          uploadStream.end(buffer);
        });

        // Vérifiez si le résultat a un secure_url
        if (uploadResult && "secure_url" in uploadResult) {
          imageUrl = uploadResult.secure_url;
        } else {
          throw new Error("Upload to Cloudinary failed: No secure_url returned");
        }
      } catch (error) {
        console.error("Erreur lors de l'upload de l'image:", error);
        throw error;
      }
    }

    // Créer un slug unique
    const baseSlug = name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") // Retirer les accents
      .replace(/[^a-z0-9]+/g, "-") // Remplacer les caractères spéciaux par des tirets
      .replace(/^-+|-+$/g, ""); // Retirer les tirets au début et à la fin

    // Vérifier si le slug existe déjà
    let slug = baseSlug;
    let counter = 1;
    while (await prisma.artist.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    const artist = await prisma.artist.create({
      data: {
        name,
        bio,
        genre,
        imageUrl: imageUrl || null,
        videoUrl,
        codePlayer,
        urlPlayer,
        socialLinks: socialLinks,
        slug,
      },
    });

    revalidatePath("/admin/artist");
    revalidatePath("/home/artists");
    
    return artist;
  } catch (error) {
    console.error("Erreur lors de la création de l'artiste:", error);
    throw error;
  }
};

export const updateArtist = async (
  id: string,
  formData: FormData,
  actualImage: string | null
) => {
  console.log("🔧 [updateArtist] Début de la mise à jour pour l'artiste ID:", id);
  console.log("📝 [updateArtist] FormData reçu:");
  console.log("  - name:", formData.get("name"));
  console.log("  - bio:", formData.get("bio")?.toString().substring(0, 50) + "...");
  console.log("  - genre:", formData.get("genre"));
  console.log("  - socialLinks:", formData.get("socialLinks"));
  
  const updateData: {
    name?: string;
    bio?: string | null;
    genre?: string | null;
    imageUrl?: string;
    videoUrl?: string | null;
    codePlayer?: string | null;
    urlPlayer?: string | null;
    socialLinks?: { [key: string]: any } | undefined;
  } = {};

  const imageUrl = formData.get("imageUrl") as string | null;

  if (formData.has("name")) {
    updateData.name = formData.get("name") as string;
  }
  if (formData.has("codePlayer")) {
    updateData.codePlayer = formData.get("codePlayer") as string;
  }
  if (formData.has("urlPlayer")) {
    updateData.urlPlayer = formData.get("urlPlayer") as string;
  }

  if (formData.has("bio")) {
    updateData.bio = formData.get("bio") as string | null;
  }

  if (formData.has("genre")) {
    updateData.genre = formData.get("genre") as string | null;
  }
  if (formData.has("videoUrl")) {
    updateData.videoUrl = formData.get("videoUrl") as string | null;
  }

  // Si une URL d'image a été fournie et qu'elle est différente de l'actuelle, l'utiliser
  if (imageUrl && imageUrl.trim() && imageUrl !== actualImage) {
    updateData.imageUrl = imageUrl;
  } else if (actualImage) {
    // Sinon garder l'image actuelle
    updateData.imageUrl = actualImage;
  }

  if (formData.has("socialLinks")) {
    const socialLinksString = formData.get("socialLinks") as string | null;
    console.log("🔗 [updateArtist] socialLinks brut:", socialLinksString);

    if (socialLinksString) {
      try {
        const linksArray = JSON.parse(socialLinksString);
        console.log("🔗 [updateArtist] socialLinks parsé:", linksArray);

        if (Array.isArray(linksArray)) {
          updateData.socialLinks = linksArray
            .map((link) => {
              if (link.name && link.url) {
                return { id: link.id, name: link.name, url: link.url };
              }
              return null;
            })
            .filter((item) => item !== null);
          console.log("🔗 [updateArtist] socialLinks traité:", updateData.socialLinks);
        } else {
          console.error("Le format des liens sociaux n'est pas un tableau");
          updateData.socialLinks = []; // Valeur par défaut
        }
      } catch (error) {
        console.error("Erreur lors du parsing JSON :", error);
        updateData.socialLinks = [];
      }
    } else {
      updateData.socialLinks = [];
    }
  }

  const updatedArtist = await prisma.artist.update({
    where: { id },
    data: {
      name: updateData.name,
      bio: updateData.bio,
      genre: updateData.genre,
      imageUrl: updateData.imageUrl,
      videoUrl: updateData.videoUrl,
      codePlayer: updateData.codePlayer,
      urlPlayer: updateData.urlPlayer,
      socialLinks: updateData.socialLinks,
      slug: updateData.name?.toLowerCase().replace(" ", "-").toLowerCase(),
    },
  });

  console.log("✅ [updateArtist] Artiste mis à jour dans la DB:");
  console.log("  - ID:", updatedArtist.id);
  console.log("  - name:", updatedArtist.name);
  console.log("  - bio:", updatedArtist.bio?.substring(0, 50) + "...");
  console.log("  - socialLinks:", updatedArtist.socialLinks);

  // Invalider le cache Next.js pour les routes concernées
  revalidatePath('/api/artists');
  revalidatePath(`/admin/artist/${id}`);
  revalidatePath(`/home/artists/${updatedArtist.slug}`);
  console.log("🔄 [updateArtist] Cache invalidé pour les routes");

  return updatedArtist;
};

export const deleteArtist = async (artistId: string) => {
  const artist = await prisma.artist.delete({
    where: { id: artistId },
  });
  if (!artist.imageUrl) {
    return artist;
  }

  const publicId = artist.imageUrl
    .replace(/.*\/upload\/(?:v\d+\/)?/, "")
    .split(".")[0];

  if (!publicId) {
    console.error("Public ID de l'image non trouvé.");
    return artist;
  }

  try {
    const result = await cloudinary.uploader.destroy(publicId);
    console.log("Résultat de suppression sur Cloudinary :", result);
  } catch (error) {
    console.error("Erreur lors de la suppression sur Cloudinary :", error);
  }

  return artist;
};

import CarImageModel from "@/app/models/carimage";
import { NextRequest, NextResponse } from "next/server";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { mkdir, writeFile } from "fs/promises";
import fs from "fs";
import { v2 as cloudinary } from "cloudinary";
import connectDB from "@/lib/db";
import { requireSession } from "@/lib/session";

// SAVE GALLERY IMAGES
export async function POST(request: NextRequest) {
  const denied = await requireSession();
  if (denied) return denied;

  try {
    const data = await request.formData();
    const carID = data.get("carID") as string;
    const files = data.getAll("gallery_images") as File[];

    cloudinary.config({
      cloud_name: 'dn48eveti',
      api_key: '661585856545528',
      api_secret: process.env.CLOUDINARY_SECRET,
    });

    if (files.length === 0) {
      return NextResponse.json({ msg: "NO_FILES_PROVIDED" }, { status: 400 });
    }

    await connectDB();
    // El editor de vehiculos necesita el uuid y la url de lo que se subio para mostrarlo sin
    // volver a pedir toda la galeria, por eso se devuelven las imagenes creadas.
    const createdImages: any[] = [];
    for (const file of files) {
      const bytes = await file.arrayBuffer()
      const buffer = Buffer.from(bytes)
      const cloudinaryResponse: any = await new Promise((resolve, reject) => {
        cloudinary.uploader
          .upload_stream({}, (error, result) => {
            if (error) {
              reject(error);
            }
            resolve(result);
          })
          .end(buffer);
      });

      console.log('cloudinaryResponse', cloudinaryResponse);

      // order con la hora deja las fotos nuevas al final de la galeria, detras de las que ya
      // estaban (que tienen 0 o su posicion chica). Como se suben de a una con await, Date.now()
      // avanza entre una y otra y mantienen el orden en que llegaron.
      const created = await CarImageModel.create({
        carID,
        path: cloudinaryResponse.secure_url,
        uuid: uuidv4(),
        public_id: cloudinaryResponse.public_id,
        order: Date.now(),
      });
      createdImages.push(created);
    }

    return NextResponse.json({ msg: "FILES_UPLOADED", images: createdImages });
  } catch (error) {
    return NextResponse.json({ msg: "ERORR_UPLOAD_FILES" }, { status: 400 });
  }
}

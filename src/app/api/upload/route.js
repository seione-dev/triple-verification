// src/app/api/upload/route.js
// Receives an image file, uploads it to Supabase Storage
// Returns the public URL to be saved with the transaction

import { NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"

export async function POST(request) {
  try {
    const formData = await request.formData()
    const file     = formData.get("receipt")

    // Validate file exists
    if (!file) {
      return NextResponse.json(
        { error: "No file provided" },
        { status: 400 }
      )
    }

    // Validate file type — only images allowed
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"]
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Only image files are allowed (JPEG, PNG, WebP, GIF)" },
        { status: 400 }
      )
    }

    // Validate file size — max 5MB
    const maxSize = 5 * 1024 * 1024
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: "File size must be under 5MB" },
        { status: 400 }
      )
    }

    // Create a unique filename to prevent collisions
    const timestamp  = Date.now()
    const extension  = file.name.split(".").pop()
    const filename   = `receipt-${timestamp}.${extension}`

    // Convert file to buffer for upload
    const buffer     = await file.arrayBuffer()
    const fileBuffer = Buffer.from(buffer)

    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from("receipts")
      .upload(filename, fileBuffer, {
        contentType: file.type,
        upsert: false,
      })

    if (error) {
      console.error("Supabase upload error:", error)
      return NextResponse.json(
        { error: "Failed to upload file" },
        { status: 500 }
      )
    }

    // Get the public URL
    const { data: urlData } = supabase.storage
      .from("receipts")
      .getPublicUrl(filename)

    return NextResponse.json(
      { url: urlData.publicUrl },
      { status: 201 }
    )

  } catch (error) {
    console.error("Upload route error:", error)
    return NextResponse.json(
      { error: "Failed to process upload" },
      { status: 500 }
    )
  }
}
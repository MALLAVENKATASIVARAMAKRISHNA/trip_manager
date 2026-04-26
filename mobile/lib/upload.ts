import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";

import { parseTicketUpload } from "./api";
import { supabase } from "./supabase";

const BUCKET = "ticket-pdfs";

export type UploadAttempt = {
  fileName: string;
  uploadId?: string;
  ok: boolean;
  error?: string;
};

export async function pickAndUploadPdfs(tripId: string): Promise<UploadAttempt[]> {
  const result = await DocumentPicker.getDocumentAsync({
    type: "application/pdf",
    multiple: true,
    copyToCacheDirectory: true,
  });
  if (result.canceled || !result.assets?.length) return [];

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("not signed in");

  const out: UploadAttempt[] = [];
  for (const asset of result.assets) {
    const attempt: UploadAttempt = { fileName: asset.name, ok: false };
    try {
      const fileBytes = await FileSystem.readAsStringAsync(asset.uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      const arrayBuffer = base64ToArrayBuffer(fileBytes);

      // Pre-allocate the upload row to get a stable id for the storage path.
      const { data: uploadRow, error: insertErr } = await supabase
        .from("ticket_uploads")
        .insert({
          trip_id: tripId,
          uploaded_by: user.id,
          file_name: asset.name,
          mime_type: asset.mimeType ?? "application/pdf",
          storage_path: "pending",
          parse_status: "pending",
        })
        .select()
        .single();
      if (insertErr || !uploadRow) {
        throw insertErr ?? new Error("failed to create upload row");
      }

      const storagePath = `${tripId}/${uploadRow.id}.pdf`;
      const { error: storageErr } = await supabase.storage
        .from(BUCKET)
        .upload(storagePath, arrayBuffer, {
          contentType: "application/pdf",
          upsert: false,
        });
      if (storageErr) throw storageErr;

      await supabase
        .from("ticket_uploads")
        .update({ storage_path: storagePath })
        .eq("id", uploadRow.id);

      // Fire-and-forget the parser. Errors are surfaced via the row's
      // parse_status, which the UI polls.
      parseTicketUpload(uploadRow.id).catch((e) => {
        console.warn("parser call failed", e);
      });

      attempt.uploadId = uploadRow.id;
      attempt.ok = true;
    } catch (e) {
      attempt.error = (e as Error).message;
    }
    out.push(attempt);
  }
  return out;
}

function base64ToArrayBuffer(b64: string): ArrayBuffer {
  const binary = globalThis.atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

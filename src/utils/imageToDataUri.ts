/**
 * Convert an image buffer to a data URI string.
 * If contentType is "image/png", use "png"; otherwise use "jpeg".
 */
export const imageToDataUri = (imageBytes: Buffer, contentType: string) => {
    const base64Data = imageBytes.toString("base64");
    const mediaType = contentType === "image/png" ? "png" : "jpeg";
    return `data:image/${mediaType};base64,${base64Data}`;
};

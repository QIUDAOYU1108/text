
export enum AdDimension {
  SQUARE = "1200*1200",
  LANDSCAPE = "1200*628",
  PORTRAIT = "960*1200",
  STORY = "900*1600"
}

export interface ImageFile {
  id: string;
  file: File;
  preview: string;
}

export interface CsvRow {
  country: string;
  copy: string;
}

export interface AdRequest {
  image: string; // base64
  country: string;
  copy: string;
  stylePrompt: string;
  dimension: AdDimension;
}

export interface GeneratedAd {
  id: string;
  imageUrl: string;
  country: string;
  dimension: AdDimension;
  originalImageId: string;
  styleUsed: string;
}

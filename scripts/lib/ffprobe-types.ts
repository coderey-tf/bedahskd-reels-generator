export interface FFprobeStream {
  codec_type?: string;
  codec_name?: string;
  pix_fmt?: string;
  width?: number;
  height?: number;
  r_frame_rate?: string;
  bit_rate?: string;
  sample_rate?: string;
}

export interface FFprobeResult {
  streams: FFprobeStream[];
  format?: {
    duration?: string;
    format_name?: string;
    size?: string;
  };
}

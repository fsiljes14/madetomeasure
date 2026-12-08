// Cutout — writes a greyscale subject mask (white = person) for each input photo,
// using macOS Vision's on-device foreground segmentation (no model download).
//
// Usage: swift tools/cutout.swift <out-dir> <image>...
// Output: <out-dir>/<image-basename>.png, same size as the input.
import AppKit
import CoreImage
import Vision

let args = CommandLine.arguments
guard args.count >= 3 else {
    FileHandle.standardError.write("usage: swift tools/cutout.swift <out-dir> <image>...\n".data(using: .utf8)!)
    exit(1)
}
let outDir = URL(fileURLWithPath: args[1], isDirectory: true)
try? FileManager.default.createDirectory(at: outDir, withIntermediateDirectories: true)
let context = CIContext()
var failed = 0

for path in args[2...] {
    let url = URL(fileURLWithPath: path)
    let out = outDir.appendingPathComponent(url.deletingPathExtension().lastPathComponent + ".png")
    do {
        let handler = VNImageRequestHandler(url: url)
        let request = VNGenerateForegroundInstanceMaskRequest()
        try handler.perform([request])
        guard let result = request.results?.first else { throw NSError(domain: "cutout", code: 1) }
        // Mask for every detected subject, scaled back to the source resolution.
        let buffer = try result.generateScaledMaskForImage(forInstances: result.allInstances, from: handler)
        let mask = CIImage(cvPixelBuffer: buffer)
        guard let cg = context.createCGImage(mask, from: mask.extent, format: .L8, colorSpace: CGColorSpaceCreateDeviceGray()) else {
            throw NSError(domain: "cutout", code: 2)
        }
        let rep = NSBitmapImageRep(cgImage: cg)
        try rep.representation(using: .png, properties: [:])!.write(to: out)
    } catch {
        failed += 1
        FileHandle.standardError.write("failed: \(path) \(error)\n".data(using: .utf8)!)
    }
}
print("masks: \(args.count - 2 - failed) ok, \(failed) failed")

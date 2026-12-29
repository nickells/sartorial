// Cuts the subject out of each photo with the Mac's own image tools, and says whether a person is in it.
// Usage: cutout <in.jpg> <out.png> [<in> <out> ...]. Prints one line of JSON per photo.
import CoreImage
import Foundation
import Vision

let context = CIContext()
let files = Array(CommandLine.arguments.dropFirst())

func cut(_ input: String, _ output: String) -> [String: Any] {
  var result: [String: Any] = ["in": input, "ok": false]
  guard let image = CIImage(contentsOf: URL(fileURLWithPath: input)) else { return result }
  let handler = VNImageRequestHandler(ciImage: image)
  let faces = VNDetectFaceRectanglesRequest(), people = VNDetectHumanRectanglesRequest(), hands = VNDetectHumanHandPoseRequest(), mask = VNGenerateForegroundInstanceMaskRequest()
  people.upperBodyOnly = false
  hands.maximumHandCount = 1
  do {
    try handler.perform([faces, people, hands, mask])
    result["faces"] = faces.results?.count ?? 0
    result["people"] = people.results?.count ?? 0
    result["hands"] = (hands.results ?? []).filter { $0.confidence > 0.6 }.count
    guard let found = mask.results?.first else { return result }
    let full = CIImage(cvPixelBuffer: try found.generateMaskedImage(ofInstances: found.allInstances, from: handler, croppedToInstancesExtent: false))
    let trimmed = CIImage(cvPixelBuffer: try found.generateMaskedImage(ofInstances: found.allInstances, from: handler, croppedToInstancesExtent: true))
    result["things"] = found.allInstances.count
    result["width"] = trimmed.extent.width / full.extent.width
    result["height"] = trimmed.extent.height / full.extent.height
    try context.writePNGRepresentation(of: trimmed, to: URL(fileURLWithPath: output), format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
    result["ok"] = true
  } catch { result["error"] = "\(error)" }
  return result
}

for pair in stride(from: 0, to: files.count - 1, by: 2) {
  autoreleasepool {
    let line = try! JSONSerialization.data(withJSONObject: cut(files[pair], files[pair + 1]))
    print(String(data: line, encoding: .utf8)!)
  }
}

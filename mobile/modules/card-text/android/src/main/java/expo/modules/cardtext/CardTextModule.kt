package expo.modules.cardtext

import android.net.Uri
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Reads the text on a photo of a paper business card, on the phone.
class CardTextModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("CardText")

    AsyncFunction("recognize") { uri: String, promise: Promise ->
      val context = appContext.reactContext
      if (context == null) {
        promise.reject("ERR_NO_CONTEXT", "The app is not ready", null)
        return@AsyncFunction
      }
      try {
        val image = InputImage.fromFilePath(context, Uri.parse(uri))
        TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
          .process(image)
          .addOnSuccessListener { result ->
            // Keep the reading order of lines, block by block
            val lines = result.textBlocks.flatMap { b -> b.lines.map { it.text } }
            promise.resolve(lines.joinToString("\n"))
          }
          .addOnFailureListener { e -> promise.reject("ERR_RECOGNIZE", e.message ?: "Text recognition failed", e) }
      } catch (e: Exception) {
        promise.reject("ERR_IMAGE", e.message ?: "Could not open the photo", e)
      }
    }
  }
}

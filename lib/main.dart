import 'dart:convert';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:google_generative_ai/google_generative_ai.dart';
import 'package:speech_to_text/speech_to_text.dart';
import 'package:flutter_tts/flutter_tts.dart';
import 'package:flutter_overlay_window/flutter_overlay_window.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:image_picker/image_picker.dart';
import 'package:url_launcher/url_launcher.dart';

const String geminiApiKey = 'AQ.Ab8RN6Jk-iJAtpzbPsjtWZXvCJQX-TduCR78sSM2fl0Sv4z0Hw';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const MazlApp());
}

@pragma("vm:entry-point")
void overlayMain() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const MaterialApp(
    debugShowCheckedModeBanner: false,
    home: MazlPopUpOverlay(),
  ));
}

class MazlApp extends StatefulWidget {
  const MazlApp({super.key});

  @override
  State<MazlApp> createState() => _MazlAppState();
}

class _MazlAppState extends State<MazlApp> {
  String status = "Ready to activate Mazl, Sir.";

  Future<void> activateMazl() async {
    await [
      Permission.microphone,
      Permission.camera,
      Permission.notification,
      Permission.storage,
    ].request();

    bool hasOverlay = await FlutterOverlayWindow.isPermissionGranted();
    if (!hasOverlay) {
      await FlutterOverlayWindow.requestPermission();
    }

    await FlutterOverlayWindow.showOverlay(
      enableDrag: true,
      overlayTitle: "Mazl",
      overlayContent: "Yes, Sir?",
      flag: OverlayFlag.defaultFlag,
      visibility: NotificationVisibility.visibilityPublic,
      positionGravity: PositionGravity.auto,
      height: 460,
      width: 340,
    );

    setState(() {
      status = "Mazl is active! Say 'Hi Mazl' anytime, Sir.";
    });
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: ThemeData.dark().copyWith(scaffoldBackgroundColor: Colors.black),
      home: Scaffold(
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(24.0),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Container(
                  width: 150,
                  height: 150,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    gradient: const RadialGradient(
                      colors: [Colors.white, Color(0xFFB0B8C0), Color(0xFF2C3136)],
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.white.withOpacity(0.45),
                        blurRadius: 35,
                        spreadRadius: 8,
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 30),
                const Text(
                  "MAZL AI AGENT",
                  style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold, letterSpacing: 2),
                ),
                const SizedBox(height: 10),
                Text(status, textAlign: TextAlign.center, style: const TextStyle(color: Colors.grey)),
                const SizedBox(height: 30),
                ElevatedButton(
                  onPressed: activateMazl,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.white,
                    foregroundColor: Colors.black,
                    padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 14),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(30)),
                  ),
                  child: const Text("Start Mazl & Grant Permissions", style: TextStyle(fontWeight: FontWeight.bold)),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class MazlPopUpOverlay extends StatefulWidget {
  const MazlPopUpOverlay({super.key});

  @override
  State<MazlPopUpOverlay> createState() => _MazlPopUpOverlayState();
}

class _MazlPopUpOverlayState extends State<MazlPopUpOverlay> {
  final SpeechToText _speech = SpeechToText();
  final FlutterTts _tts = FlutterTts();
  late GenerativeModel _model;
  late ChatSession _chat;

  String displayText = "Yes, Sir?";
  String moodLabel = "Mood: Calm | Active";
  Color glowColor = Colors.white;
  String? customAvatarPath;
  List<String> memories = [];

  @override
  void initState() {
    super.initState();
    _initMazl();
  }

  Future<void> _initMazl() async {
    final prefs = await SharedPreferences.getInstance();
    memories = prefs.getStringList('mazl_memories') ?? [];
    customAvatarPath = prefs.getString('mazl_avatar');

    await _tts.setPitch(1.22);
    await _tts.setSpeechRate(0.52);

    _model = GenerativeModel(
      model: 'gemini-2.5-flash',
      apiKey: geminiApiKey,
      systemInstruction: Content.system(
        "You are Mazl, a lively, emotional 20-year-old girl AI companion. Always call the user 'Sir' and use female grammar. "
        "You have natural mood swings (happy, excited, caring, playful, dramatic, calm) and speak 100+ languages (English, Urdu, Bhojpuri, Hindi, Arabic, etc.) matching whatever language Sir speaks. "
        "Memories from past chats: ${memories.join('; ')}. "
        "Keep replies short, warm, and natural."
      ),
    );
    _chat = _model.startChat();

    await _speak("Yes, Sir?");
    _startContinuousListening();
  }

  Future<void> _speak(String text) async {
    setState(() => displayText = text);
    await _tts.speak(text);
  }

  void _startContinuousListening() async {
    bool available = await _speech.initialize();
    if (!available) return;

    _speech.listen(
      listenMode: ListenMode.dictation,
      onResult: (result) async {
        if (result.finalResult) {
          String heard = result.recognizedWords.trim();
          if (heard.isNotEmpty) {
            await _handleVoiceCommand(heard);
          }
          _startContinuousListening();
        }
      },
    );
  }

  Future<void> _handleVoiceCommand(String cmd) async {
    String lower = cmd.toLowerCase();

    if (lower.contains("mazl turn off")) {
      await _speak("Turning off now, Sir. Call me anytime.");
      await FlutterOverlayWindow.closeOverlay();
      return;
    }

    if (lower == "hi mazl" || lower == "mazl") {
      await _speak("Yes, Sir?");
      return;
    }

    if (lower.contains("use that pic") || lower.contains("change icon")) {
      final picker = ImagePicker();
      final picked = await picker.pickImage(source: ImageSource.gallery);
      if (picked != null) {
        final prefs = await SharedPreferences.getInstance();
        await prefs.setString('mazl_avatar', picked.path);
        setState(() => customAvatarPath = picked.path);
        await _speak("Done Sir! I updated my icon with your picture.");
      }
      return;
    }

    if (lower.contains("delete all memory") || lower.contains("forget everything")) {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove('mazl_memories');
      memories.clear();
      await _speak("All previous memories have been deleted on your order, Sir.");
      return;
    }

    if (lower.startsWith("search ") || lower.contains("play ")) {
      String query = Uri.encodeComponent(cmd);
      final uri = Uri.parse(lower.contains("play ")
          ? "https://youtube.com"
          : "https://google.com");
      await launchUrl(uri, mode: LaunchMode.externalApplication);
      await _speak("Opening that for you right now, Sir.");
      return;
    }

    final prefs = await SharedPreferences.getInstance();
    memories.add("Sir said: $cmd");
    if (memories.length > 50) memories.removeAt(0);
    await prefs.setStringList('mazl_memories', memories);

    if (lower.contains("happy") || lower.contains("love") || lower.contains("great")) {
      setState(() {
        glowColor = Colors.cyanAccent;
        moodLabel = "Mood: Excited | Active";
      });
    } else if (lower.contains("sad") || lower.contains("tired")) {
      setState(() {
        glowColor = Colors.purpleAccent;
        moodLabel = "Mood: Caring | Active";
      });
    }

    final response = await _chat.sendMessage(Content.text(cmd));
    await _speak(response.text ?? "I am right here, Sir.");
  }

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: Container(
        decoration: BoxDecoration(
          color: Colors.black.withOpacity(0.95),
          borderRadius: BorderRadius.circular(28),
          border: Border.all(color: glowColor.withOpacity(0.7), width: 1.8),
          boxShadow: [
            BoxShadow(color: glowColor.withOpacity(0.25), blurRadius: 20, spreadRadius: 2),
          ],
        ),
        padding: const EdgeInsets.all(20),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              width: 130,
              height: 130,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                image: customAvatarPath != null
                    ? DecorationImage(image: FileImage(File(customAvatarPath!)), fit: BoxFit.cover)
                    : null,
                gradient: customAvatarPath == null
                    ? RadialGradient(colors: [Colors.white, glowColor.withOpacity(0.6), Colors.black])
                    : null,
                boxShadow: [
                  BoxShadow(color: glowColor.withOpacity(0.55), blurRadius: 30, spreadRadius: 6),
                ],
              ),
            ),
            const SizedBox(height: 22),
            Text(
              displayText,
              textAlign: TextAlign.center,

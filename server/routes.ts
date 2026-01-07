import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage, analyzeQuick, analyzeDeep } from "./storage";
import { analyzeRequestSchema, insertSavedWordSchema } from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  app.post("/api/analyze/quick", async (req, res) => {
    try {
      const parsed = analyzeRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request", details: parsed.error.errors });
      }

      const { text, context } = parsed.data;
      const normalizedForm = text.replace(/[\u064B-\u065F\u0670]/g, "").trim();
      
      const cached = await storage.getCachedQuickAnalysis(normalizedForm);
      if (cached) {
        return res.json(cached);
      }

      const analysis = analyzeQuick(text, context);
      await storage.cacheQuickAnalysis(analysis);
      
      return res.json(analysis);
    } catch (error) {
      console.error("Quick analysis error:", error);
      return res.status(500).json({ error: "Analysis failed" });
    }
  });

  app.post("/api/analyze/deep", async (req, res) => {
    try {
      const parsed = analyzeRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request", details: parsed.error.errors });
      }

      const { text, context } = parsed.data;
      const normalizedForm = text.replace(/[\u064B-\u065F\u0670]/g, "").trim();
      
      const cached = await storage.getCachedDeepAnalysis(normalizedForm);
      if (cached) {
        return res.json(cached);
      }

      const analysis = analyzeDeep(text, context);
      await storage.cacheDeepAnalysis(analysis);
      
      return res.json(analysis);
    } catch (error) {
      console.error("Deep analysis error:", error);
      return res.status(500).json({ error: "Analysis failed" });
    }
  });

  app.get("/api/saved-words", async (req, res) => {
    try {
      const words = await storage.getSavedWords();
      return res.json(words);
    } catch (error) {
      console.error("Get saved words error:", error);
      return res.status(500).json({ error: "Failed to get saved words" });
    }
  });

  app.post("/api/saved-words", async (req, res) => {
    try {
      const parsed = insertSavedWordSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request", details: parsed.error.errors });
      }

      const savedWord = await storage.createSavedWord(parsed.data);
      return res.status(201).json(savedWord);
    } catch (error) {
      console.error("Save word error:", error);
      return res.status(500).json({ error: "Failed to save word" });
    }
  });

  app.delete("/api/saved-words/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteSavedWord(id);
      
      if (!deleted) {
        return res.status(404).json({ error: "Word not found" });
      }
      
      return res.status(204).send();
    } catch (error) {
      console.error("Delete word error:", error);
      return res.status(500).json({ error: "Failed to delete word" });
    }
  });

  return httpServer;
}

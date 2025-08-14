import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertMemberSchema, insertExpenseSchema, insertSettlementSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Member routes
  app.get("/api/members", async (req, res) => {
    try {
      const members = await storage.getMembers();
      res.json(members);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch members" });
    }
  });

  app.post("/api/members", async (req, res) => {
    try {
      const memberData = insertMemberSchema.parse(req.body);
      const member = await storage.createMember(memberData);
      res.status(201).json(member);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid member data", details: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create member" });
      }
    }
  });

  app.put("/api/members/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const memberData = insertMemberSchema.partial().parse(req.body);
      const member = await storage.updateMember(id, memberData);
      
      if (!member) {
        res.status(404).json({ error: "Member not found" });
        return;
      }
      
      res.json(member);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid member data", details: error.errors });
      } else {
        res.status(500).json({ error: "Failed to update member" });
      }
    }
  });

  app.delete("/api/members/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteMember(id);
      
      if (!success) {
        res.status(404).json({ error: "Member not found" });
        return;
      }
      
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete member" });
    }
  });

  // Expense routes  
  app.get("/api/expenses", async (req, res) => {
    try {
      const expenses = await storage.getExpenses();
      res.json(expenses);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch expenses" });
    }
  });

  app.post("/api/expenses", async (req, res) => {
    try {
      const expenseData = insertExpenseSchema.parse(req.body);
      const expense = await storage.createExpense(expenseData);
      res.status(201).json(expense);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid expense data", details: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create expense" });
      }
    }
  });

  app.put("/api/expenses/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const expenseData = insertExpenseSchema.partial().parse(req.body);
      const expense = await storage.updateExpense(id, expenseData);
      
      if (!expense) {
        res.status(404).json({ error: "Expense not found" });
        return;
      }
      
      res.json(expense);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid expense data", details: error.errors });
      } else {
        res.status(500).json({ error: "Failed to update expense" });
      }
    }
  });

  app.delete("/api/expenses/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteExpense(id);
      
      if (!success) {
        res.status(404).json({ error: "Expense not found" });
        return;
      }
      
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete expense" });
    }
  });

  // Settlement routes
  app.get("/api/settlements", async (req, res) => {
    try {
      const settlements = await storage.getSettlements();
      res.json(settlements);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch settlements" });
    }
  });

  app.post("/api/settlements", async (req, res) => {
    try {
      const settlementData = insertSettlementSchema.parse(req.body);
      const settlement = await storage.createSettlement(settlementData);
      res.status(201).json(settlement);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid settlement data", details: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create settlement" });
      }
    }
  });

  app.put("/api/settlements/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const settlementData = insertSettlementSchema.partial().parse(req.body);
      const settlement = await storage.updateSettlement(id, settlementData);
      
      if (!settlement) {
        res.status(404).json({ error: "Settlement not found" });
        return;
      }
      
      res.json(settlement);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid settlement data", details: error.errors });
      } else {
        res.status(500).json({ error: "Failed to update settlement" });
      }
    }
  });

  app.delete("/api/settlements", async (req, res) => {
    try {
      await storage.clearSettlements();
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to clear settlements" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}

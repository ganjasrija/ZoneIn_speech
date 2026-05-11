const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth");
const { 
  createNote, 
  getNotes, 
  deleteNote, 
  generateNoteFromVideo, 
  updateNote 
} = require("../controllers/notesController");

router.use(protect);

router.post("/", createNote);
router.get("/", getNotes);
router.get("/:roadmapId", getNotes);
router.delete("/:id", deleteNote);

// AI Notes specific routes
router.post("/generate", generateNoteFromVideo);
router.put("/:id", updateNote);

module.exports = router;
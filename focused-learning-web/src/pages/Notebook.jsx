import React, { useState, useEffect } from 'react';
import { 
  Notebook as NotebookIcon, Search, PlayCircle, 
  Trash2, ChevronDown, ChevronUp, Loader2, 
  Filter, Calendar, FileText, Tag, Video, Edit2, Check, X, Clock
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { fetchApi } from '../api';

const Notebook = () => {
  const [activeTab, setActiveTab] = useState('personalized'); // 'personalized' | 'general'
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedNotes, setExpandedNotes] = useState({});
  const [filterType, setFilterType] = useState('all');

  // AI Note Generation State
  const [videoUrl, setVideoUrl] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState(0);
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [editContent, setEditContent] = useState('');

  const steps = [
    { label: "Fetching transcript...", icon: <Clock className="w-4 h-4" /> },
    { label: "Using Whisper fallback...", icon: <Clock className="w-4 h-4" />, conditional: true },
    { label: "Generating AI notes...", icon: <Loader2 className="w-4 h-4 animate-spin" /> },
    { label: "Saving note...", icon: <Check className="w-4 h-4" /> }
  ];

  const loadNotes = async () => {
    try {
      setLoading(true);
      const res = await fetchApi('/notes');
      setNotes(res.notes || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotes();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this note?")) return;
    try {
      await fetchApi(`/notes/${id}`, { method: 'DELETE' });
      setNotes(notes.filter(n => n._id !== id));
    } catch (err) {
      alert(err.message);
    }
  };

  const handleGenerateAI = async (e) => {
    e.preventDefault();
    alert("Generation triggered for: " + videoUrl);
    if (!videoUrl) return;

    setIsGenerating(true);
    setGenerationStep(0);
    setError(null);

    // Simulate step progress for better UX as the backend request is one-shot
    const stepInterval = setInterval(() => {
      setGenerationStep(prev => (prev < 2 ? prev + 1 : prev));
    }, 4000);

    try {
      console.log("[Generation] Starting for URL:", videoUrl);
      const res = await fetchApi('/notes/generate', {
        method: 'POST',
        body: JSON.stringify({ videoUrl })
      });
      console.log("[Generation] Response received:", res);
      
      if (res.success) {
        setGenerationStep(3);
        setNotes([res.note, ...notes]);
        setVideoUrl('');
        setTimeout(() => setIsGenerating(false), 1000);
      }
    } catch (err) {
      setError(err.message);
      setIsGenerating(false);
    } finally {
      clearInterval(stepInterval);
    }
  };

  const handleUpdate = async (id) => {
    try {
      const res = await fetchApi(`/notes/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ content: editContent })
      });
      if (res.success) {
        setNotes(notes.map(n => n._id === id ? { ...n, content: editContent } : n));
        setEditingNoteId(null);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const toggleExpand = (id) => {
    setExpandedNotes(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', day: 'numeric', year: 'numeric' 
    });
  };

  const personalizedNotes = notes.filter(n => n.type === 'topic_notes' || n.type === 'manual_note');
  const generalNotes = notes.filter(n => n.type === 'ai_summary');

  const filteredPersonalized = filterType === 'all' 
    ? personalizedNotes 
    : personalizedNotes.filter(n => n.type === filterType);

  if (loading && notes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-96 space-y-4">
        <Loader2 className="w-10 h-10 text-primary animate-spin" />
        <p className="text-gray-500 font-bold uppercase tracking-widest text-xs">Retrieving your archives...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in pb-20 max-w-7xl mx-auto">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-white mb-2 tracking-tight">Notebook</h1>
          <p className="text-gray-400">Your personal repository of knowledge and AI insights.</p>
        </div>

        {/* Tab Switcher */}
        <div className="flex p-1.5 bg-card/50 backdrop-blur-xl border border-white/5 rounded-2xl">
          <button 
            onClick={() => setActiveTab('personalized')}
            className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeTab === 'personalized' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-gray-500 hover:text-white'
            }`}
          >
            Personalized Notes
          </button>
          <button 
            onClick={() => setActiveTab('general')}
            className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeTab === 'general' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-gray-500 hover:text-white'
            }`}
          >
            General Notes
          </button>
        </div>
      </header>

      {activeTab === 'personalized' ? (
        /* PERSONALIZED NOTES TAB */
        <div className="space-y-8">
          <div className="flex justify-end">
            <div className="relative group">
              <Filter className="w-4 h-4 text-gray-500 absolute left-4 top-1/2 -translate-y-1/2" />
              <select 
                className="bg-card border border-white/5 rounded-xl pl-11 pr-8 py-2.5 text-sm text-white focus:outline-none focus:border-primary appearance-none cursor-pointer"
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
              >
                <option value="all">All Note Types</option>
                <option value="topic_notes">Topic Notes</option>
                <option value="manual_note">Manual Notes</option>
              </select>
            </div>
          </div>

          {filteredPersonalized.length > 0 ? (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
              {filteredPersonalized.map((note) => (
                <div key={note._id} className="bg-surface/50 backdrop-blur-xl border border-white/5 rounded-[2.5rem] p-8 flex flex-col hover:border-primary/20 transition-all duration-300">
                  <div className="flex items-center justify-between mb-6">
                    <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                      note.type === 'topic_notes' 
                        ? 'bg-primary/10 text-primary border-primary/20' 
                        : 'bg-blue-500/10 text-blue-500 border-blue-500/20'
                    }`}>
                      {note.type?.replace('_', ' ')}
                    </div>
                    <span className="text-[10px] font-bold text-gray-600 uppercase">{formatDate(note.createdAt)}</span>
                  </div>

                  {note.videoTitle && (
                    <div className="flex items-center gap-3 mb-6 p-4 bg-white/5 rounded-2xl border border-white/5">
                      <PlayCircle className="w-4 h-4 text-primaryLight" />
                      <span className="text-xs font-bold text-white line-clamp-1">{note.videoTitle}</span>
                    </div>
                  )}

                  <div className="flex-1">
                    <>
                      <div className={`text-sm text-gray-400 leading-relaxed ${!expandedNotes[note._id] && 'line-clamp-6'}`}>
                        <ReactMarkdown>{note.content}</ReactMarkdown>
                      </div>
                      {note.content.length > 300 && (
                        <button 
                          onClick={() => toggleExpand(note._id)}
                          className="mt-4 text-xs font-bold text-primary hover:text-primaryLight transition-all flex items-center gap-2 group"
                        >
                          {expandedNotes[note._id] ? (
                            <><ChevronUp className="w-4 h-4 group-hover:-translate-y-0.5 transition-transform" /> Show Less</>
                          ) : (
                            <><ChevronDown className="w-4 h-4 group-hover:translate-y-0.5 transition-transform" /> Read More</>
                          )}
                        </button>
                      )}
                    </>
                  </div>

                  <div className="mt-8 pt-6 border-t border-white/5 flex items-center justify-between">
                    <div className="text-[10px] font-bold text-gray-600 uppercase tracking-widest">
                      {note.content.split(' ').length} Words
                    </div>
                    <button 
                      onClick={() => handleDelete(note._id)}
                      className="p-2 text-gray-500 hover:text-red-500 transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-32 text-center bg-card/20 rounded-[3rem] border border-white/5">
              <NotebookIcon className="w-16 h-16 text-gray-800 mb-6" />
              <h3 className="text-xl font-bold text-white mb-2">No personalized notes yet</h3>
              <p className="text-gray-500 max-w-xs">Start studying a topic to save your personal findings here.</p>
            </div>
          )}
        </div>
      ) : (
        /* GENERAL NOTES TAB */
        <div className="space-y-12">
          {/* URL Input Section */}
          <section className="bg-gradient-to-br from-primary/10 to-purple-600/5 backdrop-blur-2xl border border-primary/20 rounded-[3rem] p-8 md:p-12 shadow-2xl relative overflow-hidden">
            <div className="relative z-10">
              <h2 className="text-2xl font-black text-white mb-6 flex items-center gap-3">
                <Video className="text-red-500 w-8 h-8" />
                Generate AI Notes from Video
              </h2>
              <form onSubmit={handleGenerateAI} className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative group">
                  <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 group-focus-within:text-primary transition-colors" />
                  <input 
                    type="text"
                    placeholder="Paste YouTube Video URL here..."
                    className="w-full bg-black/40 border border-white/10 rounded-2xl py-4 pl-14 pr-4 text-white focus:outline-none focus:border-primary/50 transition-all"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    disabled={isGenerating}
                  />
                </div>
                <button 
                  type="submit"
                  disabled={!videoUrl || isGenerating}
                  className="px-8 py-4 bg-primary hover:bg-primaryDark text-white font-black rounded-2xl shadow-xl shadow-primary/20 transition-all active:scale-95 disabled:opacity-50 disabled:active:scale-100 flex items-center justify-center gap-3"
                >
                  {isGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <PlayCircle className="w-5 h-5" />}
                  {isGenerating ? 'Generating...' : 'Generate Notes'}
                </button>
              </form>

              {error && (
                <div className="mt-6 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-500 text-xs font-bold animate-shake">
                  {error}
                </div>
              )}

              {isGenerating && (
                <div className="mt-8 grid grid-cols-1 md:grid-cols-4 gap-4 animate-fade-in">
                  {steps.map((step, idx) => (
                    <div key={idx} className={`flex items-center gap-3 p-4 rounded-2xl border transition-all ${
                      generationStep >= idx ? 'bg-primary/20 border-primary/30 text-white' : 'bg-white/5 border-white/5 text-gray-600'
                    }`}>
                      {generationStep > idx ? <Check className="w-4 h-4 text-green-400" /> : step.icon}
                      <span className="text-[10px] font-black uppercase tracking-widest">{step.label}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* AI Notes List */}
          <div className="grid grid-cols-1 gap-8">
            {generalNotes.length > 0 ? (
              generalNotes.map((note) => (
                <div key={note._id} className="bg-surface/50 backdrop-blur-xl border border-white/5 rounded-[2.5rem] p-10 flex flex-col md:flex-row gap-8 hover:border-primary/20 transition-all duration-300">
                  <div className="md:w-1/3 space-y-4">
                    <div className="flex items-center gap-2 text-primaryLight font-bold text-[10px] uppercase tracking-widest">
                      <Tag size={12} /> AI Summary
                    </div>
                    <h3 className="text-xl font-bold text-white leading-tight">{note.videoTitle}</h3>
                    <div className="flex items-center gap-2 text-gray-500 text-xs">
                      <Calendar size={14} /> {formatDate(note.createdAt)}
                    </div>
                    <div className="pt-4 flex gap-3">
                      <button 
                        onClick={() => {
                          setEditingNoteId(note._id);
                          setEditContent(note.content);
                        }}
                        className="flex-1 py-3 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-bold text-white transition-all flex items-center justify-center gap-2"
                      >
                        <Edit2 size={14} /> Edit
                      </button>
                      <button 
                        onClick={() => handleDelete(note._id)}
                        className="p-3 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-xl transition-all"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 bg-black/20 rounded-3xl p-8 border border-white/5 relative">
                    {editingNoteId === note._id ? (
                      <div className="space-y-4 animate-fade-in">
                        <textarea 
                          className="w-full bg-transparent border border-primary/30 rounded-xl p-4 text-sm text-gray-300 min-h-[300px] focus:outline-none"
                          value={editContent}
                          onChange={(e) => setEditContent(e.target.value)}
                        />
                        <div className="flex justify-end gap-3">
                          <button onClick={() => setEditingNoteId(null)} className="px-4 py-2 text-gray-500 text-xs font-bold uppercase">Cancel</button>
                          <button onClick={() => handleUpdate(note._id)} className="px-6 py-2 bg-primary text-white rounded-lg text-xs font-bold uppercase shadow-lg shadow-primary/20">Save Changes</button>
                        </div>
                      </div>
                    ) : (
                    <>
                      <div className={`prose prose-invert max-w-none text-sm text-gray-400 ${!expandedNotes[note._id] && 'line-clamp-[12]'}`}>
                        <ReactMarkdown>{note.content}</ReactMarkdown>
                      </div>
                      {note.content.length > 500 && (
                        <button 
                          onClick={() => toggleExpand(note._id)}
                          className="mt-4 text-xs font-bold text-primary hover:text-primaryLight transition-all flex items-center gap-2 group"
                        >
                          {expandedNotes[note._id] ? (
                            <><ChevronUp className="w-4 h-4 group-hover:-translate-y-0.5 transition-transform" /> Show Less</>
                          ) : (
                            <><ChevronDown className="w-4 h-4 group-hover:translate-y-0.5 transition-transform" /> Read More</>
                          )}
                        </button>
                      )}
                    </>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-32 text-center bg-card/20 rounded-[3rem] border border-white/5">
                <Video className="w-16 h-16 text-gray-800 mb-6" />
                <h3 className="text-xl font-bold text-white mb-2">No AI summaries yet</h3>
                <p className="text-gray-500 max-w-xs">Paste a YouTube URL above to generate structured study notes automatically.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Notebook;

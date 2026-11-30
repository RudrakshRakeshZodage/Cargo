import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { 
  FileText, 
  Upload, 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle, 
  X, 
  ShieldCheck, 
  Filter, 
  Info, 
  ExternalLink,
  ChevronRight,
  Eye
} from 'lucide-react';

export default function DocumentsPage() {
  const { currentRole, notify, triggerRefresh, refreshKey, navigateToShipment } = useApp();
  const [documents, setDocuments] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [filterType, setFilterType] = useState("All");

  // Upload Form State
  const [uploadShipmentId, setUploadShipmentId] = useState("CG-2026-001");
  const [uploadDocType, setUploadDocType] = useState("Commercial Invoice");
  const [uploadFilename, setUploadFilename] = useState("");
  const [uploadRawText, setUploadRawText] = useState("");

  useEffect(() => {
    fetchData();
  }, [refreshKey]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [shipRes] = await Promise.all([
        fetch('/api/shipments')
      ]);
      const shipData = await shipRes.json();
      setShipments(shipData);
      
      // Collect all documents across shipments
      const allDocs = [];
      for (const s of shipData) {
        if (s.documents) {
          allDocs.push(...s.documents);
        }
      }
      setDocuments(allDocs);
      if (allDocs.length > 0 && !selectedDoc) {
        setSelectedDoc(allDocs[0]);
      }
    } catch (e) {
      notify("Error", "Could not load documents", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!uploadFilename.trim()) {
      notify("Missing Filename", "Please specify document filename.", "warning");
      return;
    }

    try {
      const formData = new FormData();
      formData.append("shipment_id", uploadShipmentId);
      formData.append("document_type", uploadDocType);
      formData.append("filename", uploadFilename);
      formData.append("uploaded_by_role", currentRole.id);
      formData.append("extracted_text", uploadRawText);

      const res = await fetch('/api/documents/upload', {
        method: 'POST',
        body: formData
      });

      if (!res.ok) throw new Error("Upload failed");
      const newDoc = await res.json();
      
      notify(
        "Document Analyzed & Saved",
        `OCR Extracted. Validation Status: ${newDoc.validation_status} (${(newDoc.confidence_score * 100).toFixed(0)}% confidence).`,
        "success"
      );
      setIsUploadOpen(false);
      setUploadFilename("");
      setUploadRawText("");
      triggerRefresh();
    } catch (e) {
      notify("Upload Error", "Could not complete document upload.", "error");
    }
  };

  const handleAction = async (docId, statusAction) => {
    try {
      const res = await fetch(`/api/documents/${docId}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: statusAction,
          actor_role: currentRole.id,
          rejection_reason: statusAction === "Rejected" ? "HSN tariff classification does not match shipping manifest." : null
        })
      });
      if (res.ok) {
        notify("Status Updated", `Document marked as ${statusAction}.`, "success");
        triggerRefresh();
      }
    } catch (e) {
      notify("Error", "Failed to update document status.", "error");
    }
  };

  const filteredDocs = documents.filter(d => {
    if (filterType !== "All" && d.document_type !== filterType) return false;
    return true;
  });

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-[#0A192F] tracking-tight">AI Document Intelligence Hub</h1>
            <span className="text-xs font-bold uppercase tracking-wider bg-blue-100 text-blue-800 border border-blue-200 px-2 py-0.5 rounded-full flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-blue-600 fill-current" />
              OCR Field Extraction
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Automatic compliance verification, missing fields detector, discrepancy audits, and multi-party sign-off.
          </p>
        </div>

        <button
          onClick={() => setIsUploadOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all"
        >
          <Upload className="w-4 h-4" />
          <span>Upload & Audit Document</span>
        </button>
      </div>

      {/* Disclaimers & Regulatory Banner */}
      <div className="p-4 bg-blue-50/70 border border-blue-200/80 rounded-2xl text-xs text-blue-900 flex items-start gap-3">
        <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <b>Regulatory Notice:</b> CargoConnect AI Document Assistant provides automated operational parsing, schema validation, and consistency checks to reduce port demurrage. It is an operational verification aid and does not constitute legally authoritative customs clearance certification.
        </div>
      </div>

      {/* Filter Row */}
      <div className="cargo-card p-4 flex items-center justify-between text-xs">
        <div className="flex items-center gap-3">
          <span className="font-bold text-slate-600 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5 text-blue-600" />
            Filter Document Type:
          </span>
          {["All", "Commercial Invoice", "Bill of Lading", "Packing List", "Customs Declaration"].map(t => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                filterType === t
                  ? "bg-[#0A192F] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <span className="text-[11px] font-semibold text-slate-500">
          Total Documents: <b>{filteredDocs.length}</b>
        </span>
      </div>

      {/* Two Column Layout: Document List + AI Inspection Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Document List (7 cols) */}
        <div className="lg:col-span-7 space-y-3">
          {filteredDocs.map(doc => {
            const isSelected = selectedDoc?.id === doc.id;
            return (
              <div
                key={doc.id}
                onClick={() => setSelectedDoc(doc)}
                className={`cargo-card p-4 cursor-pointer transition-all ${
                  isSelected ? "border-blue-600 ring-2 ring-blue-500/10 shadow-sm" : "hover:border-slate-300"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-xs">{doc.document_type} (v{doc.version})</span>
                        <span className="font-mono text-[10px] font-bold bg-slate-100 text-blue-700 px-1.5 py-0.5 rounded">
                          {doc.shipment_id}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5">{doc.filename} • {doc.file_size}</div>
                      <div className="text-[10px] text-slate-400 mt-1">Uploaded by: {doc.uploaded_by_role}</div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5">
                    <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ${
                      doc.status === "Approved" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" :
                      doc.status === "Rejected" ? "bg-rose-50 text-rose-700 border border-rose-200" :
                      "bg-amber-50 text-amber-700 border border-amber-200"
                    }`}>
                      {doc.status}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500">
                      {(doc.confidence_score * 100).toFixed(0)}% AI Score
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Selected Document AI Deep Dive (5 cols) */}
        <div className="lg:col-span-5">
          {selectedDoc ? (
            <div className="cargo-card p-6 sticky top-24 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">{selectedDoc.document_type}</h3>
                  <p className="text-[11px] text-slate-500 font-mono">{selectedDoc.filename}</p>
                </div>
                <button
                  onClick={() => navigateToShipment(selectedDoc.shipment_id)}
                  className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
                >
                  <span>{selectedDoc.shipment_id}</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>

              {/* Status and Action Buttons */}
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px]">Verification State:</span>
                  <span className="font-bold text-slate-800">{selectedDoc.validation_status}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {selectedDoc.status !== "Approved" && (
                    <button
                      onClick={() => handleAction(selectedDoc.id, "Approved")}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
                    >
                      Approve
                    </button>
                  )}
                  {selectedDoc.status !== "Rejected" && (
                    <button
                      onClick={() => handleAction(selectedDoc.id, "Rejected")}
                      className="px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 text-xs font-bold transition-colors"
                    >
                      Reject
                    </button>
                  )}
                </div>
              </div>

              {/* Extracted Fields */}
              <div>
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">Extracted Semantic Attributes</div>
                <div className="space-y-1.5 text-xs">
                  {Object.entries(JSON.parse(selectedDoc.extracted_fields_json || "{}")).map(([k, v]) => (
                    <div key={k} className="flex justify-between p-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                      <span className="text-slate-500 capitalize">{k.replace(/_/g, ' ')}:</span>
                      <span className="font-semibold text-slate-800 font-mono">{String(v)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Attention Alerts (if any) */}
              {selectedDoc.validation_status !== "Verified" && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    Compliance Action Required
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    Document requires review. Commercial Incoterms specification was omitted and master booking weight diverges by 300kg.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="cargo-card p-12 text-center text-slate-400 text-xs">
              Select a document to inspect AI OCR field extractions and compliance state.
            </div>
          )}
        </div>
      </div>

      {/* Upload Document Modal */}
      {isUploadOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full p-6 animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Upload & AI Audit Document</h3>
              <button onClick={() => setIsUploadOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Target Shipment</label>
                <select
                  value={uploadShipmentId}
                  onChange={(e) => setUploadShipmentId(e.target.value)}
                  className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl px-3 py-2 font-mono"
                >
                  {shipments.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.id} — {s.title} ({s.origin} ➔ {s.destination})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Document Classification</label>
                <select
                  value={uploadDocType}
                  onChange={(e) => setUploadDocType(e.target.value)}
                  className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl px-3 py-2 font-semibold"
                >
                  <option value="Commercial Invoice">Commercial Invoice</option>
                  <option value="Bill of Lading">Bill of Lading</option>
                  <option value="Packing List">Packing List</option>
                  <option value="Certificate of Origin">Certificate of Origin</option>
                  <option value="Customs Declaration">Customs Declaration</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Document File Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Commercial_Invoice_INV-8922_Corrected.pdf"
                  value={uploadFilename}
                  onChange={(e) => setUploadFilename(e.target.value)}
                  className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl px-3 py-2"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Simulated OCR Raw Document Text</label>
                <textarea
                  rows={4}
                  placeholder="Paste document text or leave blank for automated AI feature extraction (e.g. INVOICE INV-8922, TOTAL: USD 1,845,000, INCOTERMS: FOB ROTTERDAM, WEIGHT: 14200 KG)"
                  value={uploadRawText}
                  onChange={(e) => setUploadRawText(e.target.value)}
                  className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl p-3 font-mono text-[11px]"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsUploadOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-md shadow-blue-500/20"
                >
                  Upload & Analyze
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

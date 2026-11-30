import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  FileText,
  Upload,
  AlertTriangle,
  X,
  Filter,
  Info,
  ExternalLink
} from 'lucide-react';

export default function DocumentsPage() {
  const { currentRole, notify, triggerRefresh, refreshKey, navigateToShipment } = useApp();
  const [documents, setDocuments] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [filterType, setFilterType] = useState("All");

  const [uploadShipmentId, setUploadShipmentId] = useState("CG-2026-001");
  const [uploadDocType, setUploadDocType] = useState("Commercial Invoice");
  const [uploadFilename, setUploadFilename] = useState("");
  const [uploadRawText, setUploadRawText] = useState("");

  useEffect(() => {
    fetchData();
  }, [refreshKey]);

  const fetchData = async () => {
    try {
      const shipRes = await fetch('/api/shipments');
      const shipData = await shipRes.json();
      setShipments(shipData);

      const allDocs = [];
      for (const s of shipData) {
        if (s.documents) {
          allDocs.push(...s.documents);
        }
      }
      setDocuments(allDocs);
      if (allDocs.length > 0) {
        setSelectedDoc(prev => allDocs.find(d => d.id === prev?.id) || allDocs[0]);
      }
    } catch (e) {
      notify("Error", "Could not load documents.", "error");
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!uploadFilename.trim()) {
      notify("Filename Required", "Please specify a document filename.", "warning");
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
        "Document Audited",
        `Validation: ${newDoc.validation_status} (${(newDoc.confidence_score * 100).toFixed(0)}% OCR confidence).`,
        "success"
      );
      setIsUploadOpen(false);
      setUploadFilename("");
      setUploadRawText("");
      setSelectedDoc(newDoc);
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

  const filteredDocs = documents.filter(d => filterType === "All" || d.document_type === filterType);

  return (
    <div className="p-6 lg:p-8 space-y-5 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A] tracking-tight">Document Audit & OCR</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Automated field extraction, missing attribute checks, and stakeholder compliance sign-off.
          </p>
        </div>

        <button
          onClick={() => setIsUploadOpen(true)}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#1D4ED8] hover:bg-blue-800 text-white text-xs font-semibold transition-colors"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Upload Document</span>
        </button>
      </div>

      {/* Notice */}
      <div className="px-4 py-3 bg-[#F0F7FF] border border-blue-200/70 rounded-lg text-xs text-slate-700 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
        <div>
          <strong className="font-semibold text-slate-900">Verification Disclaimer:</strong> Automated parsing and consistency checks serve as an operational aid to spot discrepancies early and do not constitute legally authoritative customs certification.
        </div>
      </div>

      {/* Filter Bar */}
      <div className="cargo-card px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-medium text-slate-500 flex items-center gap-1.5 mr-1">
            <Filter className="w-3.5 h-3.5" />
            Type:
          </span>
          {["All", "Commercial Invoice", "Bill of Lading", "Packing List", "Customs Declaration"].map(t => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                filterType === t
                  ? "bg-[#0F172A] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-slate-500 tabular">
          Total: <strong className="text-slate-800">{filteredDocs.length}</strong>
        </span>
      </div>

      {/* Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-2.5">
          {filteredDocs.map(doc => {
            const isSelected = selectedDoc?.id === doc.id;
            return (
              <div
                key={doc.id}
                onClick={() => setSelectedDoc(doc)}
                className={`cargo-card p-4 cursor-pointer transition-colors ${
                  isSelected ? "border-[#1D4ED8] bg-blue-50/20" : "hover:border-slate-300"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 text-xs">{doc.document_type} (v{doc.version})</span>
                        <span className="font-mono text-[11px] font-medium text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
                          {doc.shipment_id}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5">{doc.filename} · {doc.file_size}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">Uploaded by {doc.uploaded_by_role}</div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1 tabular">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                      doc.status === "Approved" ? "badge-low" :
                      doc.status === "Rejected" ? "badge-critical" : "badge-medium"
                    }`}>
                      {doc.status}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {(doc.confidence_score * 100).toFixed(0)}% confidence
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-5">
          {selectedDoc ? (
            <div className="cargo-card p-5 sticky top-20 space-y-4">
              <div className="flex items-start justify-between pb-3 border-b border-slate-200">
                <div>
                  <h3 className="font-semibold text-slate-900 text-sm">{selectedDoc.document_type}</h3>
                  <p className="text-[11px] text-slate-500 font-mono mt-0.5">{selectedDoc.filename}</p>
                </div>
                <button
                  onClick={() => navigateToShipment(selectedDoc.shipment_id)}
                  className="text-xs font-mono font-medium text-blue-700 hover:underline flex items-center gap-1"
                >
                  <span>{selectedDoc.shipment_id}</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>

              <div className="flex items-center justify-between p-3 bg-[#F8FAFC] border border-slate-200 rounded-md text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-medium">Audit State</span>
                  <span className="font-semibold text-slate-900">{selectedDoc.validation_status}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {selectedDoc.status !== "Approved" && (
                    <button
                      onClick={() => handleAction(selectedDoc.id, "Approved")}
                      className="px-3 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium"
                    >
                      Approve
                    </button>
                  )}
                  {selectedDoc.status !== "Rejected" && (
                    <button
                      onClick={() => handleAction(selectedDoc.id, "Rejected")}
                      className="px-3 py-1 rounded-md border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-medium"
                    >
                      Reject
                    </button>
                  )}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">Extracted Fields</div>
                <div className="space-y-1.5 text-xs">
                  {Object.entries(JSON.parse(selectedDoc.extracted_fields_json || "{}")).map(([k, v]) => (
                    <div key={k} className="flex justify-between px-2.5 py-1.5 rounded bg-[#F8FAFC] border border-slate-200">
                      <span className="text-slate-500 capitalize">{k.replace(/_/g, ' ')}</span>
                      <span className="font-medium text-slate-900 font-mono">{String(v)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {selectedDoc.validation_status !== "Verified" && (
                <div className="p-3 rounded-md bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
                  <div className="font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    <span>Attention Needed</span>
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    Missing Incoterms specification or declared booking weight mismatch requires broker review.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="cargo-card p-10 text-center text-slate-400 text-xs">
              Select a document to inspect extracted fields.
            </div>
          )}
        </div>
      </div>

      {/* Upload Modal */}
      {isUploadOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-2xl border border-slate-200 max-w-lg w-full p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-sm font-semibold text-slate-900">Upload & Audit Document</h3>
              <button onClick={() => setIsUploadOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-3.5 mt-4 text-xs">
              <div>
                <label className="font-medium text-slate-700 block mb-1">Target Shipment</label>
                <select
                  value={uploadShipmentId}
                  onChange={(e) => setUploadShipmentId(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-md px-3 py-1.5 font-mono"
                >
                  {shipments.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.id} — {s.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-medium text-slate-700 block mb-1">Document Type</label>
                <select
                  value={uploadDocType}
                  onChange={(e) => setUploadDocType(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-md px-3 py-1.5 font-medium"
                >
                  <option value="Commercial Invoice">Commercial Invoice</option>
                  <option value="Bill of Lading">Bill of Lading</option>
                  <option value="Packing List">Packing List</option>
                  <option value="Certificate of Origin">Certificate of Origin</option>
                  <option value="Customs Declaration">Customs Declaration</option>
                </select>
              </div>

              <div>
                <label className="font-medium text-slate-700 block mb-1">Filename</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Commercial_Invoice_INV-8922_Revised.pdf"
                  value={uploadFilename}
                  onChange={(e) => setUploadFilename(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-md px-3 py-1.5"
                />
              </div>

              <div>
                <label className="font-medium text-slate-700 block mb-1">Document Text / OCR Payload</label>
                <textarea
                  rows={4}
                  placeholder="Paste text content for field extraction (e.g., INVOICE INV-8922, TOTAL: USD 1,845,000, WEIGHT: 14200 KG)"
                  value={uploadRawText}
                  onChange={(e) => setUploadRawText(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-md p-2.5 font-mono text-[11px]"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsUploadOpen(false)}
                  className="px-3.5 py-1.5 rounded-md border border-slate-300 text-slate-600 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-md bg-[#1D4ED8] hover:bg-blue-800 text-white font-semibold"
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

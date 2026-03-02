import { useState, type FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { createLink, ApiError } from "../api";

export default function LinkForm() {
    const navigate = useNavigate();
    const [targetUrl, setTargetUrl] = useState("");
    const [slug, setSlug] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setError(null);
        setSubmitting(true);

        try {
            await createLink({
                targetUrl,
                slug: slug.trim() || undefined,
            });
            navigate("/");
        } catch (err) {
            if (err instanceof ApiError) {
                setError(err.body?.message ?? err.message);
            } else if (err instanceof Error) {
                setError(err.message);
            } else {
                setError("An unexpected error occurred");
            }
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="page">
            <h1>Create Short Link</h1>
            <form onSubmit={handleSubmit} className="link-form">
                <div className="form-group">
                    <label htmlFor="targetUrl">Destination URL *</label>
                    <input
                        id="targetUrl"
                        type="url"
                        required
                        placeholder="https://example.com/my-long-url"
                        value={targetUrl}
                        onChange={(e) => setTargetUrl(e.target.value)}
                    />
                </div>
                <div className="form-group">
                    <label htmlFor="slug">
                        Custom slug <span className="hint">(optional, 3–30 chars)</span>
                    </label>
                    <input
                        id="slug"
                        type="text"
                        placeholder="my-custom-slug"
                        pattern="^[a-zA-Z0-9_-]{3,30}$"
                        title="3–30 alphanumeric characters, hyphens, or underscores"
                        value={slug}
                        onChange={(e) => setSlug(e.target.value)}
                    />
                </div>
                {error && (
                    <div className="error-msg" role="alert">
                        {error}
                    </div>
                )}
                <div className="form-actions">
                    <button type="submit" disabled={submitting} className="btn-primary">
                        {submitting ? "Creating…" : "Create Link"}
                    </button>
                    <Link to="/" className="btn-secondary">
                        Cancel
                    </Link>
                </div>
            </form>
        </div>
    );
}

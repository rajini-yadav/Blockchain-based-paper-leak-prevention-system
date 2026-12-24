import { useState } from 'react';
import { Eye, FileText, ShieldCheck } from 'lucide-react';
import './CreatePaper.css';

function CreatePaper() {

    const [preview, setPreview] = useState(null);
    const [error, setError] = useState('');

    function previewPaper(event) {

        event.preventDefault();

        const form = new FormData(event.currentTarget);

        const paper = {
            subjectName: form.get('subjectName').trim(),
            subjectCode: form.get('subjectCode').trim(),
            examType: form.get('examType'),
            semester: form.get('semester'),
            maxMarks: Number(form.get('maxMarks')),
            duration: Number(form.get('duration')),
            questions: form.get('questions').trim()
        };

        if (
            !paper.subjectName ||
            !paper.subjectCode ||
            !paper.questions
        ) {
            setError('Please complete all required fields.');
            setPreview(null);
            return;
        }

        setError('');
        setPreview(paper);
    }

    function handleChange() {
        setPreview(null);
        setError('');
    }

    return (
        <section className="create-paper">

            <div className="editor-heading">

                <h1>Create Question Paper</h1>

                <p>
                    Enter examination details and prepare
                    your question paper.
                </p>

            </div>

            <div className="security-notice">

                <ShieldCheck size={22} />

                <span>
                    This draft is temporary.
                    Leaving this page or refreshing will
                    discard your unsaved questions.
                    Secure submission is not enabled yet.
                </span>

            </div>

            <form
                className="paper-form"
                onSubmit={previewPaper}
                onChange={handleChange}
            >

                <h2>
                    <FileText size={22} />
                    Examination Details
                </h2>

                <div className="paper-fields">

                    <label>
                        Subject Name

                        <input
                            type="text"
                            name="subjectName"
                            placeholder="Enter subject name"
                            required
                        />
                    </label>

                    <label>
                        Subject Code

                        <input
                            type="text"
                            name="subjectCode"
                            placeholder="Enter subject code"
                            required
                        />
                    </label>

                    <label>
                        Examination Type

                        <select
                            name="examType"
                            defaultValue=""
                            required
                        >
                            <option value="" disabled>
                                Select exam type
                            </option>

                            <option>
                                Mid Examination
                            </option>

                            <option>
                                Semester Examination
                            </option>

                            <option>
                                Supplementary Examination
                            </option>
                        </select>
                    </label>

                    <label>
                        Semester

                        <input
                            type="number"
                            name="semester"
                            min="1"
                            max="8"
                            placeholder="Enter semester"
                            required
                        />
                    </label>

                    <label>
                        Maximum Marks

                        <input
                            type="number"
                            name="maxMarks"
                            min="1"
                            placeholder="Enter maximum marks"
                            required
                        />
                    </label>

                    <label>
                        Duration (Minutes)

                        <input
                            type="number"
                            name="duration"
                            min="1"
                            placeholder="Example: 180"
                            required
                        />
                    </label>

                </div>

                <div className="question-editor">

                    <h2>Question Paper Content</h2>

                    <p>
                        Write sections, instructions,
                        questions and marks below.
                    </p>

                    <textarea
                        name="questions"
                        rows="16"
                        placeholder={
                            'SECTION A\n\n' +
                            'Answer all questions.\n\n' +
                            '1. Enter your question here...\n\n' +
                            'SECTION B\n\n'
                        }
                        required
                    />

                </div>

                {error && (
                    <p className="editor-error" role="alert">
                        {error}
                    </p>
                )}

                <div className="editor-actions">

                    <button
                        type="submit"
                        className="preview-button"
                    >
                        <Eye size={18} />
                        Preview Paper
                    </button>

                </div>

            </form>

            {preview && (

                <section className="paper-preview">

                    <div className="preview-label">
                        QUESTION PAPER PREVIEW
                    </div>

                    <header className="preview-header">

                        <h2>{preview.examType}</h2>

                        <h3>{preview.subjectName}</h3>

                        <p>
                            Subject Code: {preview.subjectCode}
                        </p>

                        <p>
                            Semester: {preview.semester}
                        </p>

                    </header>

                    <div className="preview-details">

                        <strong>
                            Duration: {preview.duration} Minutes
                        </strong>

                        <strong>
                            Max Marks: {preview.maxMarks}
                        </strong>

                    </div>

                    <div className="preview-questions">
                        {preview.questions}
                    </div>

                    <div className="preview-footer">
                        — End of Question Paper —
                    </div>

                </section>

            )}

        </section>
    );
}

export default CreatePaper;
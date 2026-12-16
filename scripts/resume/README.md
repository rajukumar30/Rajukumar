# Portfolio resume

The public URL is `/resume`. The PDF filename must always be `Raju_Kumar_Resume.pdf`.

Edit `Raju_Kumar_Resume.py`, then run the script in a Python environment with ReportLab, PyMuPDF and the Liberation Sans fonts installed. It creates the one-page, text-selectable PDF and the mobile preview. Validate the PDF, then copy both generated files to the site's `public/` directory, preserving their names. Update both files together and keep the download link unchanged.

```sh
python scripts/resume/Raju_Kumar_Resume.py
cp scripts/resume/Raju_Kumar_Resume.pdf public/Raju_Kumar_Resume.pdf
cp scripts/resume/resume-preview.png public/resume-preview.png
```

The public résumé intentionally uses a public-facing email and excludes the phone number. Keep job-specific application résumés separate.

/**
 * Frame shared by every contribution form: title, one-line help, server error,
 * fields, and a submit button that stays disabled until the form is valid.
 */
const FormShell = ({ title, help, error, canSubmit, loading, onSubmit, children }) => {
	const handleSubmit = (e) => {
		e.preventDefault();
		if (canSubmit && !loading) onSubmit();
	};

	return (
		<form className="cf-form" onSubmit={handleSubmit} noValidate>
			<header className="cf-head">
				<h1 className="cf-title">{title}</h1>
				{help && <p className="cf-help">{help}</p>}
			</header>

			{error && (
				<div className="cf-alert" role="alert">
					<i className="bi bi-exclamation-circle" aria-hidden="true"></i>
					<span>{error}</span>
				</div>
			)}

			<div className="cf-card">{children}</div>

			<div className="cf-submit-bar">
				<button type="submit" className="cf-submit" disabled={!canSubmit || loading}>
					{loading ? (
						<>
							<span className="spinner-border spinner-border-sm" aria-hidden="true"></span>
							Sending…
						</>
					) : (
						"Send suggestion"
					)}
				</button>
			</div>
		</form>
	);
};

export default FormShell;

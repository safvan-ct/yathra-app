import { useEffect, useId, useRef, useState } from "react";
import { PICKER_LIMIT } from "./options";

/**
 * Inline searchable picker (combobox). Tap the field: a search box and up to
 * PICKER_LIMIT results from `load(query, signal)` open under it.
 * value = { id, label, sub } | null; onChange gets the picked option or null.
 */
const SearchSelect = ({
	label,
	value,
	onChange,
	load,
	toOption,
	placeholder = "Choose…",
	searchPlaceholder = "Type to search",
	disabled = false,
	disabledHint,
	minChars = 0,
	hint,
	error,
}) => {
	const uid = useId();
	const labelId = `${uid}-label`;
	const listId = `${uid}-list`;
	const wrapRef = useRef(null);
	const buttonRef = useRef(null);
	const inputRef = useRef(null);

	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState("");
	const [items, setItems] = useState([]);
	const [status, setStatus] = useState("idle"); // idle | loading | done | error
	const [active, setActive] = useState(0);
	const [retry, setRetry] = useState(0);

	// The latest loader, read inside the fetch effect without re-running it.
	const latest = useRef({ load, toOption });
	useEffect(() => {
		latest.current = { load, toOption };
	});

	const tooShort = query.trim().length < minChars;

	useEffect(() => {
		if (!open || tooShort) return undefined;
		const controller = new AbortController();
		const timer = setTimeout(async () => {
			setStatus("loading");
			try {
				const found = await latest.current.load(query.trim(), controller.signal);
				if (controller.signal.aborted) return;
				setItems(found.slice(0, PICKER_LIMIT).map(latest.current.toOption));
				setActive(0);
				setStatus("done");
			} catch {
				if (!controller.signal.aborted) setStatus("error");
			}
		}, query ? 300 : 0);
		return () => {
			clearTimeout(timer);
			controller.abort();
		};
	}, [open, query, tooShort, retry]);

	// Close on a tap outside.
	useEffect(() => {
		if (!open) return undefined;
		const onDown = (e) => {
			if (!wrapRef.current?.contains(e.target)) setOpen(false);
		};
		document.addEventListener("pointerdown", onDown);
		return () => document.removeEventListener("pointerdown", onDown);
	}, [open]);

	const openPicker = () => {
		if (disabled) return;
		setQuery("");
		setItems([]);
		setStatus("idle");
		setOpen(true);
	};

	const close = (focusButton = true) => {
		setOpen(false);
		if (focusButton) requestAnimationFrame(() => buttonRef.current?.focus());
	};

	const pick = (option) => {
		onChange(option);
		close();
	};

	const onKeyDown = (e) => {
		if (e.key === "ArrowDown") {
			e.preventDefault();
			setActive((i) => Math.min(i + 1, Math.max(items.length - 1, 0)));
		} else if (e.key === "ArrowUp") {
			e.preventDefault();
			setActive((i) => Math.max(i - 1, 0));
		} else if (e.key === "Enter") {
			e.preventDefault();
			if (items[active]) pick(items[active]);
		} else if (e.key === "Escape") {
			e.preventDefault();
			close();
		}
	};

	const showList = status === "done" && items.length > 0 && !tooShort;

	return (
		<div className={`cf-field cf-select-wrap${error ? " has-error" : ""}`} ref={wrapRef}>
			<span className="cf-label" id={labelId}>
				{label}
			</span>

			{!open ? (
				<div className="cf-select-row">
					<button
						ref={buttonRef}
						type="button"
						className={`cf-select${value ? " has-value" : ""}`}
						onClick={openPicker}
						disabled={disabled}
						aria-haspopup="listbox"
						aria-expanded="false"
						aria-labelledby={`${labelId} ${uid}-value`}
					>
						<span className="cf-select-text" id={`${uid}-value`}>
							{value ? (
								<>
									<span className="cf-select-value">{value.label}</span>
									{value.sub && <span className="cf-select-sub">{value.sub}</span>}
								</>
							) : (
								<span className="cf-select-placeholder">{disabled && disabledHint ? disabledHint : placeholder}</span>
							)}
						</span>
						{!value && <i className="bi bi-chevron-down cf-select-chevron" aria-hidden="true"></i>}
					</button>
					{value && !disabled && (
						<button type="button" className="cf-select-clear" onClick={() => onChange(null)} aria-label={`Clear ${label}`}>
							<i className="bi bi-x-lg" aria-hidden="true"></i>
						</button>
					)}
				</div>
			) : (
				<div className="cf-picker">
					<div className="cf-picker-search">
						<i className="bi bi-search" aria-hidden="true"></i>
						<input
							ref={inputRef}
							type="search"
							className="cf-picker-input"
							value={query}
							onChange={(e) => setQuery(e.target.value)}
							onKeyDown={onKeyDown}
							placeholder={searchPlaceholder}
							autoFocus
							autoComplete="off"
							role="combobox"
							aria-labelledby={labelId}
							aria-expanded={showList}
							aria-controls={listId}
							aria-autocomplete="list"
							aria-activedescendant={showList ? `${uid}-opt-${active}` : undefined}
						/>
						<button type="button" className="cf-picker-close" onClick={() => close()} aria-label="Close">
							<i className="bi bi-x-lg" aria-hidden="true"></i>
						</button>
					</div>

					<ul className="cf-picker-list" id={listId} role="listbox" aria-labelledby={labelId}>
						{tooShort ? (
							<li className="cf-picker-state">Type at least {minChars} letters</li>
						) : status === "loading" || status === "idle" ? (
							<li className="cf-picker-state">
								<span className="spinner-border spinner-border-sm" aria-hidden="true"></span>
								Searching…
							</li>
						) : status === "error" ? (
							<li className="cf-picker-state">
								Couldn't load the list.
								<button type="button" onClick={() => setRetry((n) => n + 1)}>
									Retry
								</button>
							</li>
						) : !items.length ? (
							<li className="cf-picker-state">No matches{query ? ` for “${query.trim()}”` : ""}</li>
						) : (
							items.map((option, i) => (
								<li
									key={option.id}
									id={`${uid}-opt-${i}`}
									role="option"
									aria-selected={value?.id === option.id}
									className={`cf-picker-option${i === active ? " is-active" : ""}${value?.id === option.id ? " is-selected" : ""}`}
									onPointerDown={(e) => e.preventDefault()}
									onClick={() => pick(option)}
									onMouseEnter={() => setActive(i)}
								>
									<span className="cf-select-text">
										<span className="cf-select-value">{option.label}</span>
										{option.sub && <span className="cf-select-sub">{option.sub}</span>}
									</span>
									{value?.id === option.id && <i className="bi bi-check-lg" aria-hidden="true"></i>}
								</li>
							))
						)}
					</ul>
				</div>
			)}

			{error ? (
				<span className="cf-error-text">{error}</span>
			) : (
				hint && <span className="cf-hint">{hint}</span>
			)}
		</div>
	);
};

export default SearchSelect;

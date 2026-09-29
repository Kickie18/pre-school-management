"""Streamlit UI for the AI Developer Onboarding Copilot (Phase 8).

A thin, failure-tolerant front end over ``CopilotService``. Every interaction is
wrapped so the user always sees a friendly message instead of a stack trace, and
each answer shows its sources and measured latency. Run with:

    streamlit run app.py
"""

from __future__ import annotations

import streamlit as st

from src.runtime.health import healthcheck
from src.runtime.service import CopilotService

st.set_page_config(page_title="AI Developer Onboarding Copilot", page_icon="🧭")


@st.cache_resource(show_spinner=False)
def _load_service() -> CopilotService:
    return CopilotService()


def main() -> None:
    st.title("AI Developer Onboarding Copilot")
    st.caption("Grounded answers from approved onboarding documentation.")

    # Health/status in the sidebar; degrade gracefully if init fails.
    try:
        service = _load_service()
        report = healthcheck()
        with st.sidebar:
            st.subheader("Service status")
            st.write("Environment:", report["environment"])
            if report["healthy"] and service.rag_available:
                st.success("Healthy")
            else:
                st.warning("Running in degraded mode")
    except Exception:  # noqa: BLE001 - never crash the UI on startup
        st.error(
            "The copilot could not start correctly. Some features may be "
            "unavailable. Please try again shortly."
        )
        return

    query = st.text_input("Ask an onboarding question:")
    if st.button("Ask") and query.strip():
        try:
            with st.spinner("Thinking..."):
                response = service.ask(query)
        except Exception:  # noqa: BLE001 - graceful UI error, no stack trace
            st.error("Something went wrong answering that. Please try again shortly.")
            return

        if response.degraded:
            st.warning(response.answer)
        else:
            st.write(response.answer)
            if response.sources:
                st.caption("Sources: " + ", ".join(response.sources))
        st.caption(f"Answered in {response.latency_ms} ms")


if __name__ == "__main__":
    main()

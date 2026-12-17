"use client";

import { Component, type ReactNode } from "react";

interface GraphErrorBoundaryProps {
  children: ReactNode;
  onFallbackToList?: () => void;
}

interface GraphErrorBoundaryState {
  hasError: boolean;
}

export class GraphErrorBoundary extends Component<
  GraphErrorBoundaryProps,
  GraphErrorBoundaryState
> {
  state: GraphErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): GraphErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex min-h-[440px] flex-col items-center justify-center gap-4 rounded-[20px] bg-deep-abyss p-6 text-center text-pure-white"
        >
          <p className="font-display text-[20px] font-extrabold text-pure-white">
            Peta jaringan gagal dimuat
          </p>
          <p className="max-w-md text-[14px] font-medium leading-[1.55] text-fog-border">
            Terjadi kendala saat merender peta jaringan pada browser Anda. Anda
            tetap dapat menelusuri data melalui daftar instansi.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => this.setState({ hasError: false })}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[56px] bg-neon-pulse px-6 py-2.5 text-[14px] font-bold text-obsidian-shell transition-opacity hover:opacity-90"
            >
              Coba lagi
            </button>
            {this.props.onFallbackToList && (
              <button
                type="button"
                onClick={this.props.onFallbackToList}
                className="inline-flex min-h-[44px] items-center justify-center rounded-[56px] bg-obsidian-shell px-6 py-2.5 text-[14px] font-bold text-pure-white transition-colors hover:bg-graphite-fill"
              >
                Buka Daftar Instansi
              </button>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

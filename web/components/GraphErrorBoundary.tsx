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
          className="flex min-h-[440px] flex-col items-center justify-center gap-4 rounded-[2px] border border-mist bg-obsidian p-6 text-center text-white"
        >
          <p className="font-sans text-[18px] font-bold text-white">
            Peta jaringan gagal dimuat
          </p>
          <p className="max-w-md text-[14px] font-normal leading-[1.55] text-mist">
            Terjadi kendala saat merender peta jaringan pada browser Anda. Anda
            tetap dapat menelusuri data melalui daftar instansi.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => this.setState({ hasError: false })}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[2px] bg-white px-5 py-2.5 text-[14px] font-medium text-pure-black transition-colors hover:bg-glacier-tint"
            >
              Coba lagi
            </button>
            {this.props.onFallbackToList && (
              <button
                type="button"
                onClick={this.props.onFallbackToList}
                className="inline-flex min-h-[44px] items-center justify-center rounded-[2px] border border-ash bg-transparent px-5 py-2.5 text-[14px] font-medium text-white transition-colors hover:border-white"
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

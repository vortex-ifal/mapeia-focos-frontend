type OccurrencesEmptyStateProps = {
  filtered?: boolean;
};

export function OccurrencesEmptyState({
  filtered = false,
}: OccurrencesEmptyStateProps) {
  return (
    <div
      className="
        mf-empty-state
        rounded-mf-md
        border
        border-dashed
        border-mf-border
        bg-mf-canvas
        px-6
        py-12
      "
    >
      <p
        className="
          text-mf-label
          font-semibold
          text-mf-ink
        "
      >
        {filtered
          ? "Nenhuma ocorrência encontrada."
          : "Nenhuma ocorrência cadastrada."}
      </p>

      {filtered ? (
        <p
          className="
            mt-2
            text-mf-caption
            text-mf-muted
          "
        >
          Tente alterar os termos da busca ou os filtros selecionados.
        </p>
      ) : null}
    </div>
  );
}
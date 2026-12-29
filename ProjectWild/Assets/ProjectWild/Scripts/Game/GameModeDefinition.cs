using UnityEngine;

namespace ProjectWild.Game
{
    /// <summary>
    /// One game mode as shown on a lobby kiosk. Tuning asset: edit it in the inspector.
    /// <see cref="rulesBuilt"/> is the honest flag. A mode with no rules still loads its map,
    /// so you can walk the level, but nothing scores or ends the round.
    /// </summary>
    [CreateAssetMenu(menuName = "Project Wild/Game Mode")]
    public class GameModeDefinition : ScriptableObject
    {
        public string key = "tag";
        public string displayName = "TAG";
        public string tagline = "One tagger. Run.";
        public Color accent = new Color(0.31f, 0.64f, 1f);

        [Tooltip("True only when ProjectWild.Core rules exist for this mode.")]
        public bool rulesBuilt;

        /// <summary>What the kiosk prints under the tagline. Never claims more than is built.</summary>
        public string Status => rulesBuilt ? "rules ready - solo practice" : "not built yet - free roam only";
    }
}

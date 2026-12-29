using ProjectWild.Creatures;
using UnityEngine;

namespace ProjectWild.Player
{
    /// <summary>Feeds one player's live voice loudness into one creature's face, so it reacts as they speak.</summary>
    public class VoiceFace : MonoBehaviour
    {
        public VoiceLevel source;
        public WildCreature target;

        void Update()
        {
            if (target == null || target.Animation == null) return;
            target.Animation.Loudness = source != null ? source.Loudness : 0f;
        }
    }
}

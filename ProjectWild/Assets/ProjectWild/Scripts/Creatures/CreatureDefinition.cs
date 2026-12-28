using UnityEngine;

namespace ProjectWild.Creatures
{
    public enum CrestStyle { Antlers, FlameHorns, Antennae, TallEars }
    public enum Expression { Neutral, Happy, Surprised, Focused }

    /// <summary>Everything that makes one WILD look different from another.</summary>
    [CreateAssetMenu(menuName = "Project Wild/Creature")]
    public class CreatureDefinition : ScriptableObject
    {
        public string displayName = "Moss";
        [TextArea] public string personality;

        [Header("Body")]
        [Tooltip("Radius of the body at evenly spaced heights, bottom to top.")]
        public float[] bodyProfile = { 0.05f, 0.24f, 0.28f, 0.24f, 0.05f };
        public float bodyHeight = 0.55f;
        public float headRadius = 0.2f;
        public float armLength = 0.34f;
        public float armThickness = 0.09f;
        public float handSize = 0.11f;
        public float eyeSize = 0.05f;
        [Tooltip("Small clumps over the body: leaves on MOSS.")]
        public int tufts;
        [Tooltip("Glowing seams: lava cracks on EMBER.")]
        public int glowSeams;

        [Header("Crest")]
        public CrestStyle crest;
        public float crestSize = 0.18f;

        [Header("Materials")]
        public Material primary;
        public Material secondary;
        public Material accent;
        public Material glow;   // eyes and seams
        public Material dark;   // mouth
    }
}

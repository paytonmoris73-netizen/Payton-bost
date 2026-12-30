using UnityEngine;

namespace ProjectWild.Creatures
{
    public enum CreatureKind { Moss, Ember, Bubble, Zip }
    public enum Expression { Neutral, Happy, Surprised, Focused }

    /// <summary>Everything that makes one WILD look different from another. Edit to customise.</summary>
    [CreateAssetMenu(menuName = "Project Wild/Creature")]
    public class CreatureDefinition : ScriptableObject
    {
        public string displayName = "Moss";
        [TextArea] public string personality;
        public CreatureKind kind;

        [Header("Body")]
        [Tooltip("Radius of the torso at evenly spaced heights, bottom to top.")]
        public float[] bodyProfile = { 0.1f, 0.17f, 0.2f, 0.25f, 0.27f, 0.14f };
        public float bodyHeight = 0.52f;
        public float lean = 0.08f;       // how far the chest pushes forward
        public float headRadius = 0.2f;
        public float armLength = 0.38f;  // shoulder to hand, sideways
        public float armThickness = 0.1f;
        public float handSize = 0.12f;
        public float eyeSize = 0.05f;
        public float crestSize = 0.18f;

        [Header("Colours (sRGB hex)")]
        public string primary = "#4E8B2A";
        public string secondary = "#8FC43F";
        public string accent = "#8A6235";
        public string glow = "#F4FFE8";
        [Tooltip("Soft belly patch colour. Empty uses the secondary colour.")]
        public string belly = "";

        [Header("Materials")]
        public Material surface;   // white tint: colour comes from the vertices
        public Material emissive;  // same, self lit
    }
}

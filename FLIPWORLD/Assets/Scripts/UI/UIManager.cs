using UnityEngine;
using UnityEngine.UI;
using TMPro;

namespace FlipWorld.UI
{
    public class UIManager : MonoBehaviour
    {
        public static UIManager Instance { get; private set; }

        [Header("HUD")]
        [SerializeField] private TextMeshProUGUI collectibleText;
        [SerializeField] private TextMeshProUGUI timerText;
        [SerializeField] private Image gravityIndicator;

        [Header("Panels")]
        [SerializeField] private GameObject pausePanel;
        [SerializeField] private GameObject levelCompletePanel;
        [SerializeField] private TextMeshProUGUI completionTimeText;

        [Header("Gravity Indicator Sprites")]
        [SerializeField] private Sprite gravityDownSprite;
        [SerializeField] private Sprite gravityUpSprite;
        [SerializeField] private Sprite gravityLeftSprite;
        [SerializeField] private Sprite gravityRightSprite;

        private bool _isPaused;

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(gameObject);
                return;
            }
            Instance = this;
        }

        private void Start()
        {
            if (pausePanel) pausePanel.SetActive(false);
            if (levelCompletePanel) levelCompletePanel.SetActive(false);

            var lm = Level.LevelManager.Instance;
            if (lm != null)
            {
                lm.OnCollectibleGathered += UpdateCollectibleCount;
                lm.OnLevelComplete += ShowLevelComplete;
            }
        }

        private void Update()
        {
            var lm = Level.LevelManager.Instance;
            if (lm != null && lm.LevelActive && timerText != null)
            {
                float t = lm.LevelTimer;
                int minutes = (int)(t / 60f);
                float seconds = t % 60f;
                timerText.text = $"{minutes:00}:{seconds:05.2f}";
            }

            if (Input.GetKeyDown(KeyCode.Escape))
                TogglePause();
        }

        public void UpdateCollectibleCount(int count)
        {
            if (collectibleText) collectibleText.text = count.ToString();
        }

        public void UpdateGravityIndicator(Core.GravityAxis axis)
        {
            if (gravityIndicator == null) return;

            float angle = axis switch
            {
                Core.GravityAxis.Down => 0f,
                Core.GravityAxis.Up => 180f,
                Core.GravityAxis.Left => -90f,
                Core.GravityAxis.Right => 90f,
                _ => 0f
            };

            gravityIndicator.rectTransform.rotation = Quaternion.Euler(0, 0, angle);
        }

        public void TogglePause()
        {
            _isPaused = !_isPaused;
            if (pausePanel) pausePanel.SetActive(_isPaused);
            Time.timeScale = _isPaused ? 0f : 1f;
        }

        public void ShowLevelComplete()
        {
            if (levelCompletePanel) levelCompletePanel.SetActive(true);

            var lm = Level.LevelManager.Instance;
            if (completionTimeText != null && lm != null)
            {
                float t = lm.LevelTimer;
                int minutes = (int)(t / 60f);
                float seconds = t % 60f;
                completionTimeText.text = $"Time: {minutes:00}:{seconds:05.2f}";
            }
        }

        public void OnRestartButton()
        {
            Time.timeScale = 1f;
            Level.LevelManager.Instance?.RestartLevel();
        }

        public void OnResumeButton()
        {
            if (_isPaused) TogglePause();
        }
    }
}
